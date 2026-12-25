const dns = require('dns').promises;
const net = require('net');

// Private and special addresses that must not be visited
const blocked = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
].forEach(([ip, bits]) => blocked.addSubnet(ip, bits, 'ipv4'));
blocked.addSubnet('2001::', 32, 'ipv6');
blocked.addSubnet('2002::', 16, 'ipv6');

// Normal public IPv6 addresses are all inside this range
const publicV6 = new net.BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');

function isPublicAddress(address) {
  const type = net.isIP(address);
  if (type === 4) return !blocked.check(address, 'ipv4');
  if (type === 6) {
    return publicV6.check(address, 'ipv6') && !blocked.check(address, 'ipv6');
  }
  return false;
}

async function validateUrl(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > 2048) {
    throw new Error('Please enter a URL');
  }

  let url;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error('Invalid URL. Example: https://example.com');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('URL must start with http:// or https://');
  }
  if (url.username || url.password) {
    throw new Error('URL must not contain a username or password');
  }

  // Find the IP address(es) behind the website name
  const host = url.hostname.replace(/^\[|\]$/g, '');
  let addresses;
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new Error('Website address was not found');
  }

  if (!addresses.every((a) => isPublicAddress(a.address))) {
    throw new Error('Local and private addresses are not allowed');
  }

  return url.href;
}

module.exports = { validateUrl, isPublicAddress };