import express from 'express';
import { query } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// GET /api/budget - get today's summary + recent logs
router.get('/', authenticate, async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const prefResult = await query(
      'SELECT daily_budget, currency FROM user_preferences WHERE user_id = $1',
      [req.user.userId]
    );
    const prefs = prefResult.rows[0] || { daily_budget: 0, currency: 'USD' };

    const todayResult = await query(
      'SELECT COALESCE(SUM(amount), 0) as total_spent FROM budget_logs WHERE user_id = $1 AND date = $2',
      [req.user.userId, targetDate]
    );

    const logsResult = await query(
      'SELECT id, date, category, description, amount, created_at FROM budget_logs WHERE user_id = $1 AND date = $2 ORDER BY created_at DESC',
      [req.user.userId, targetDate]
    );

    const totalSpent = parseFloat(todayResult.rows[0].total_spent);
    const dailyBudget = parseFloat(prefs.daily_budget) || 0;
    const remaining = dailyBudget - totalSpent;

    return res.json({
      date: targetDate,
      daily_budget: dailyBudget,
      total_spent: totalSpent,
      remaining,
      currency: prefs.currency,
      percentage_used: dailyBudget > 0 ? Math.min(100, (totalSpent / dailyBudget) * 100) : 0,
      logs: logsResult.rows,
    });
  } catch (err) {
    console.error('Budget get error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/budget - add expense
router.post('/', authenticate, async (req, res) => {
  const { category, description, amount, date } = req.body;
  if (!amount || isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount is required' });
  }

  try {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const result = await query(
      'INSERT INTO budget_logs (user_id, date, category, description, amount) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.userId, targetDate, category || 'Other', description || '', parseFloat(amount)]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Budget post error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/budget/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM budget_logs WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    return res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Budget delete error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/budget/history - last 7 days summary
router.get('/history', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT date, COALESCE(SUM(amount), 0) as total_spent
       FROM budget_logs
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '6 days'
       GROUP BY date ORDER BY date ASC`,
      [req.user.userId]
    );

    const prefResult = await query(
      'SELECT daily_budget, currency FROM user_preferences WHERE user_id = $1',
      [req.user.userId]
    );
    const prefs = prefResult.rows[0] || { daily_budget: 0, currency: 'USD' };

    return res.json({ history: result.rows, daily_budget: prefs.daily_budget, currency: prefs.currency });
  } catch (err) {
    console.error('Budget history error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/budget/limit - update daily budget
router.patch('/limit', authenticate, async (req, res) => {
  const { daily_budget, currency } = req.body;
  if (!daily_budget || isNaN(daily_budget) || daily_budget <= 0) {
    return res.status(400).json({ error: 'Valid daily budget is required' });
  }

  try {
    const existing = await query('SELECT id FROM user_preferences WHERE user_id = $1', [req.user.userId]);
    if (existing.rows.length > 0) {
      await query(
        'UPDATE user_preferences SET daily_budget=$1, currency=$2, updated_at=NOW() WHERE user_id=$3',
        [parseFloat(daily_budget), currency || 'USD', req.user.userId]
      );
    } else {
      await query(
        'INSERT INTO user_preferences (user_id, daily_budget, currency) VALUES ($1, $2, $3)',
        [req.user.userId, parseFloat(daily_budget), currency || 'USD']
      );
    }
    return res.json({ message: 'Budget updated', daily_budget: parseFloat(daily_budget), currency: currency || 'USD' });
  } catch (err) {
    console.error('Budget limit error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
