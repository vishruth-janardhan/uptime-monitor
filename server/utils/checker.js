const http = require('http');
const https = require('https');
const dns = require('dns');
const net = require('net');
const Monitor = require('../models/Monitor');
const { isPublicAddress } = require('./validateUrl');

// Check the IP again at connection time, so private addresses stay blocked
function safeLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    if (!addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new Error('Private address blocked'));
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
}

// Visit one URL and report what happened
function checkUrl(address) {
  return new Promise((resolve) => {
    const start = Date.now();
    const done = (ok, statusCode, error) =>
      resolve({ ok, statusCode, error, responseTime: Date.now() - start, checkedAt: new Date() });

    try {
      const url = new URL(address);
      const host = url.hostname.replace(/^\[|\]$/g, '');
      if (net.isIP(host) && !isPublicAddress(host)) {
        return done(false, undefined, 'Private address blocked');
      }

      const client = url.protocol === 'https:' ? https : http;
      const request = client.get(
        url,
        { lookup: safeLookup, agent: false, signal: AbortSignal.timeout(10000) },
        (response) => {
          const code = response.statusCode;
          done(code >= 200 && code < 400, code);
          response.destroy(); // we don't need the page content
        }
      );
      request.on('error', (err) => {
        const message = err.name === 'AbortError' ? 'Timed out' : err.message;
        done(false, undefined, message.slice(0, 200));
      });
    } catch (err) {
      done(false, undefined, err.message.slice(0, 200));
    }
  });
}

// Check one monitor and save the result
async function checkMonitor(monitor) {
  const result = await checkUrl(monitor.url);

  const updated = await Monitor.findByIdAndUpdate(
    monitor._id,
    {
      // Count this check, and count it as a success or a failure
      $inc: {
        totalChecks: 1,
        ...(result.ok ? { successfulChecks: 1 } : { consecutiveFailures: 1 }),
      },
      $set: {
        lastResponseTime: result.responseTime,
        lastCheckedAt: result.checkedAt,
        // A success resets the failure count
        ...(result.ok && { consecutiveFailures: 0, status: 'UP' }),
      },
      // Keep only the latest 1,440 checks
      $push: { history: { $each: [result], $slice: -1440 } },
    },
    { returnDocument: 'after' }
  );
  if (!updated) return; // it was deleted during the check

  if (result.ok) {
    // Close the downtime period, if one is open
    await Monitor.updateOne(
      { _id: monitor._id, incidents: { $elemMatch: { endedAt: null } } },
      { $set: { 'incidents.$.endedAt': result.checkedAt } }
    );
  } else if (updated.consecutiveFailures >= 3 && updated.status !== 'DOWN') {
    await Monitor.updateOne(
      { _id: monitor._id },
      {
        $set: { status: 'DOWN' },
        $push: { incidents: { $each: [{ startedAt: result.checkedAt }], $slice: -50 } },
      }
    );
  }
}

let running = false;

async function checkAll() {
  if (running) return; // don't overlap with the previous round
  running = true;
  try {
    const monitors = await Monitor.find({}, 'url');
    const results = await Promise.allSettled(monitors.map(checkMonitor));
    results
      .filter((r) => r.status === 'rejected')
      .forEach((r) => console.error('Check failed:', r.reason.message));
  } catch (err) {
    console.error('Checker error:', err.message);
  } finally {
    running = false;
  }
}

function startChecker() {
  checkAll();
  setInterval(checkAll, 60 * 1000);
}

module.exports = { startChecker, checkUrl };