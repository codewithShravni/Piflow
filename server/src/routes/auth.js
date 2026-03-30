const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken, hashPassword, comparePassword } = require('../middleware/auth');

/**
 * POST /api/auth/register
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: 'Email already in use.' });

    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    const token = generateToken(String(user._id));

    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, schedulingMode: user.schedulingMode },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials.' });

    const match = await comparePassword(password, user.passwordHash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials.' });

    const token = generateToken(String(user._id));
    res.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, schedulingMode: user.schedulingMode },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
