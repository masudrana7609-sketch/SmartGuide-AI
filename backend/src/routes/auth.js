import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, onboarded',
      [name, email, hash]
    );

    const user = result.rows[0];
    return res.status(201).json({ token: generateToken(user.id), user });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await query(
      'SELECT id, name, email, password_hash, onboarded FROM users WHERE email = $1',
      [email]
    );
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const { password_hash, ...safeUser } = user;
    return res.json({ token: generateToken(user.id), user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await query(
      'SELECT u.id, u.name, u.email, u.onboarded, p.interests, p.travel_style, p.dislikes, p.daily_budget, p.currency FROM users u LEFT JOIN user_preferences p ON u.id = p.user_id WHERE u.id = $1',
      [req.user.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'User not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/onboarding
router.post('/onboarding', authenticate, async (req, res) => {
  const { interests, travel_style, dislikes, daily_budget, currency } = req.body;
  if (!daily_budget || !travel_style) {
    return res.status(400).json({ error: 'Travel style and daily budget are required' });
  }

  try {
    const existing = await query('SELECT id FROM user_preferences WHERE user_id = $1', [req.user.userId]);
    if (existing.rows.length > 0) {
      await query(
        'UPDATE user_preferences SET interests=$1, travel_style=$2, dislikes=$3, daily_budget=$4, currency=$5, updated_at=NOW() WHERE user_id=$6',
        [interests || [], travel_style, dislikes || [], daily_budget, currency || 'USD', req.user.userId]
      );
    } else {
      await query(
        'INSERT INTO user_preferences (user_id, interests, travel_style, dislikes, daily_budget, currency) VALUES ($1, $2, $3, $4, $5, $6)',
        [req.user.userId, interests || [], travel_style, dislikes || [], daily_budget, currency || 'USD']
      );
    }

    await query('UPDATE users SET onboarded=TRUE WHERE id=$1', [req.user.userId]);

    return res.json({ message: 'Onboarding complete' });
  } catch (err) {
    console.error('Onboarding error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
