const express = require('express');
const mongoose = require('mongoose');
const Monitor = require('../models/Monitor');
const auth = require('../middleware/auth');
const { validateUrl } = require('../utils/validateUrl');

const router = express.Router();

// Every route below needs a logged-in user
router.use(auth);

// Add uptime percentage before sending to the user
function format(monitor) {
  const data = monitor.toObject();
  data.uptime = data.totalChecks
    ? Number(((data.successfulChecks / data.totalChecks) * 100).toFixed(2))
    : null;
  return data;
}

// ADD a URL
router.post('/', async (req, res) => {
  let url;
  try {
    url = await validateUrl(req.body?.url);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  try {
    if ((await Monitor.countDocuments({ user: req.userId })) >= 20) {
      return res.status(400).json({ message: 'You can monitor up to 20 URLs' });
    }
    const monitor = await Monitor.create({ user: req.userId, url });
    res.status(201).json(format(monitor));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already added this URL' });
    }
    console.error(err);
    res.status(500).json({ message: 'Could not add URL' });
  }
});

// VIEW my URLs
router.get('/', async (req, res) => {
  try {
    const monitors = await Monitor.find(
      { user: req.userId },
      { history: { $slice: -20 }, incidents: { $slice: -10 } }
    ).sort({ createdAt: -1 });
    res.json(monitors.map(format));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load URLs' });
  }
});

// DELETE my URL
router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid ID' });
  }
  try {
    const deleted = await Monitor.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });
    if (!deleted) {
      return res.status(404).json({ message: 'URL not found' });
    }
    res.json({ message: 'URL deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not delete URL' });
  }
});

module.exports = router;