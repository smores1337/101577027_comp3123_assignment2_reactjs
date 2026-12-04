const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { matchedData } = require('express-validator');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

const SALT_ROUNDS = 12;

// POST /api/v1/user/signup
async function signup(req, res) {
  const { username, email, password } = matchedData(req, { locations: ['body'] });

  const existing = await User.findOne({ $or: [{ username }, { email }] }).lean();
  if (existing) {
    const field = existing.username === username ? 'username' : 'email';
    logger.warn('Signup rejected: duplicate', { field });
    throw new ApiError(409, `A user with this ${field} already exists.`);
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ username, email, password: hash });

  logger.info('User signed up', { user_id: user._id.toString(), username });
  res.status(201).json({
    status: true,
    message: 'User created successfully.',
    user_id: user._id,
  });
}

// POST /api/v1/user/login  (username + password OR email + password)
async function login(req, res) {
  const { username, email, password } = req.body;
  const filter = username ? { username: String(username).trim() } : { email: String(email).trim().toLowerCase() };

  const user = await User.findOne(filter).select('+password');
  // Same message for unknown user and wrong password (no account enumeration).
  const ok = user ? await bcrypt.compare(password, user.password) : false;
  if (!ok) {
    logger.warn('Login failed: invalid credentials', { by: username ? 'username' : 'email', ip: req.ip });
    throw new ApiError(401, 'Invalid username/email or password.');
  }

  const token = jwt.sign({ sub: user._id.toString(), username: user.username }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    algorithm: 'HS256',
  });

  logger.info('Login successful', { user_id: user._id.toString(), username: user.username });
  res.status(200).json({
    status: true,
    message: 'Login successful.',
    jwt_token: token,
    user: { id: user._id, username: user.username, email: user.email },
  });
}

module.exports = { signup, login };
