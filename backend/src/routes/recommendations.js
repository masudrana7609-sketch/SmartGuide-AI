import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { query } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// POST /api/recommendations
router.post('/', authenticate, async (req, res) => {
  try {
    // Fetch user preferences — fall back to defaults if DB is unavailable or prefs missing
    let interests = [];
    let travel_style = 'budget';
    let dislikes = [];
    let daily_budget = 50;
    let currency = 'GBP';

    try {
      const prefResult = await query(
        'SELECT interests, travel_style, dislikes, daily_budget, currency FROM user_preferences WHERE user_id = $1',
        [req.user.userId]
      );
      if (prefResult.rows[0]) {
        ({ interests, travel_style, dislikes, daily_budget, currency } = prefResult.rows[0]);
      }
    } catch (dbErr) {
      console.warn('DB unavailable, using default preferences:', dbErr.message);
    }

    const prompt = `You are an expert travel advisor for students and budget travelers.

Suggest 6 diverse travel destinations for a traveler with this profile:
- Interests: ${(interests || []).join(', ') || 'general sightseeing'}
- Travel style: ${travel_style}
- Things to avoid: ${(dislikes || []).join(', ') || 'none'}
- Daily budget: ${daily_budget} ${currency}

Reply with ONLY a valid JSON array, no extra text, no markdown:
[
  {
    "name": "City, Country",
    "country": "Country",
    "description": "2-3 sentence description of why this matches the traveler",
    "estimated_daily_cost": 45,
    "currency": "${currency}",
    "highlights": ["highlight1", "highlight2", "highlight3"],
    "best_for": "type of traveler this suits",
    "budget_rating": "budget",
    "emoji": "🏙️",
    "lat": 21.0278,
    "lng": 105.8342
  }
]

Use budget_rating values: "budget", "moderate", or "splurge".
Include a mix of continents. Make sure at least 3 destinations fit within the daily budget of ${daily_budget} ${currency}.
All estimated_daily_cost values must be in ${currency}.
lat and lng must be accurate GPS coordinates for the city centre.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let destinations = [];
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      destinations = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch (e) {
      console.error('JSON parse error:', e.message);
      destinations = [];
    }

    return res.json({ destinations, daily_budget, currency });
  } catch (err) {
    console.error('Recommendations error:', err);
    return res.status(500).json({ error: 'Failed to fetch recommendations. Please try again.' });
  }
});

export default router;
