// Auth routes (BASE - owned by the team lead).
const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken, requireAuth, rateLimit } = require('../middleware/auth');
const { badRequest, text } = require('../utils/helpers');

const router = express.Router();

const authLimiter = rateLimit({ max: 20 });

const passwordProblem = (p) => {
  if (typeof p !== 'string' || p.length < 8)
    return 'password must be at least 8 characters';
  if (p.length > 72)
    return 'password is too long (max 72)';
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p))
    return 'password must contain letters and numbers';
  return null;
};

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const name = text(req.body.name);
    const email = text(req.body.email);
    const password = req.body.password;

    if (!name || !email || !password)
      return badRequest(res, 'name, email and password are required');

    const problem = passwordProblem(password);
    if (problem) return badRequest(res, problem);

    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'user'
    });

    res.status(201).json({
      token: signToken(user),
      user: user.toPublic()
    });
  } catch (err) {
    next(err);
  }
});

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const email = text(req.body.email);
    const password = req.body.password;

    if (!email || typeof password !== 'string' || !password)
      return badRequest(res, 'email and password are required');

    const user = await User.findOne({
      email: email.toLowerCase()
    }).select('+passwordHash');

    const ok = await bcrypt.compare(
      password,
      user ? user.passwordHash : DUMMY_HASH
    );

    if (!user || !ok)
      return res.status(401).json({ error: 'Invalid email or password' });

    res.json({
      token: signToken(user),
      user: user.toPublic()
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

module.exports = router;
