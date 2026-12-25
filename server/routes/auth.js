const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');

// Allow only 20 register/login attempts in 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: 'Too many attempts. Try again later.' },
});

const makeToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

router.post('/register', limiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim()))
    return res.status(400).json({ message: 'Enter a valid email' });
  if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72)
    return res.status(400).json({ message: 'Password must be 6 to 72 characters' });

  try {
    const cleanEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: cleanEmail }))
      return res.status(409).json({ message: 'Email already registered' });

    const user = await User.create({ email: cleanEmail, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: makeToken(user) });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ message: 'Email already registered' });
    console.error(err.message);
    res.status(500).json({ message: 'Could not register' });
  }
});

router.post('/login', limiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string')
    return res.status(400).json({ message: 'Email and password required' });

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Wrong email or password' });

    res.json({ token: makeToken(user) });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Could not log in' });
  }
});

module.exports = router;