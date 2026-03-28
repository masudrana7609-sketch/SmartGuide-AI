import express from 'express';
import multer from 'multer';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { query } from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed'));
  },
});

async function analyzeWithGemini(base64Image, mimeType, dailyBudget, currency, hint = '') {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const hintText = hint ? `\nThe user says this photo shows: "${hint}". Use this as context if it helps.` : '';

  const prompt = `You are an expert travel guide AI with deep knowledge of world landmarks, food, culture, and travel.
Analyze this image carefully and identify exactly what is shown.${hintText}

The traveler has a daily budget of ${dailyBudget} ${currency}.

Reply with ONLY valid JSON (no markdown, no extra text):
{
  "identified_as": "exact name of this landmark, dish, place, sign, or object",
  "location": "City, Country (best guess based on what you see)",
  "confidence": "high",
  "type": "landmark",
  "historical_context": "2-3 engaging sentences about the history and background of this place or item",
  "cultural_significance": "1-2 sentences about why this is culturally important or interesting",
  "nearby_attractions": [
    {"name": "attraction name", "description": "brief description", "estimated_cost": 10, "budget_friendly": true},
    {"name": "attraction name", "description": "brief description", "estimated_cost": 5, "budget_friendly": true},
    {"name": "attraction name", "description": "brief description", "estimated_cost": 20, "budget_friendly": false}
  ],
  "nearby_restaurants": [
    {"name": "restaurant name", "cuisine": "cuisine type", "estimated_cost_per_meal": 12, "budget_friendly": true, "why_recommended": "why this is great"},
    {"name": "restaurant name", "cuisine": "cuisine type", "estimated_cost_per_meal": 8, "budget_friendly": true, "why_recommended": "why this is great"}
  ],
  "budget_assessment": {
    "fits_budget": true,
    "estimated_cost": 15,
    "note": "Short note comparing entry/experience cost to the ${dailyBudget} ${currency} daily budget"
  },
  "travel_tips": [
    "Specific practical tip 1",
    "Specific practical tip 2",
    "Specific practical tip 3",
    "Specific practical tip 4"
  ],
  "fun_fact": "One fascinating, surprising, or little-known fact about this place or item"
}

For confidence use: "high" if clearly identified, "medium" if somewhat uncertain, "low" if unclear.
For type use: "landmark", "food", "sign", "nature", "building", "art", or "other".
All cost estimates should be in ${currency}.`;

  const result = await model.generateContent([
    { inlineData: { data: base64Image, mimeType } },
    prompt,
  ]);

  const text = result.response.text();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('No JSON in Gemini response');
  return JSON.parse(jsonMatch[0]);
}

// POST /api/image-analysis
router.post('/', authenticate, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

  try {
    const prefResult = await query(
      'SELECT daily_budget, currency FROM user_preferences WHERE user_id = $1',
      [req.user.userId]
    );
    const prefs = prefResult.rows[0] || { daily_budget: 50, currency: 'GBP' };

    const base64Image = req.file.buffer.toString('base64');
    const hint = req.body.hint?.trim() || '';

    console.log('Analyzing image with Gemini...');

    let analysis = null;
    try {
      analysis = await analyzeWithGemini(
        base64Image,
        req.file.mimetype,
        prefs.daily_budget,
        prefs.currency,
        hint
      );
      console.log('Gemini analysis OK:', analysis.identified_as);
    } catch (err) {
      console.error('Gemini error:', err.message);
    }

    if (!analysis) {
      analysis = {
        identified_as: hint || 'Travel photo',
        location: 'Unknown location',
        confidence: 'low',
        type: 'other',
        historical_context: 'Image analysis quota reached for today. It resets daily — please try again later.',
        cultural_significance: '',
        nearby_attractions: [],
        nearby_restaurants: [],
        budget_assessment: {
          fits_budget: true,
          estimated_cost: 0,
          note: `Your daily budget is ${prefs.daily_budget} ${prefs.currency}.`,
        },
        travel_tips: ['Free quota resets daily at midnight PT. Try again later or add a hint describing your photo.'],
        fun_fact: '',
      };
    }

    return res.json({
      analysis,
      daily_budget: prefs.daily_budget,
      currency: prefs.currency,
      vision_available: analysis.confidence !== 'low',
    });
  } catch (err) {
    console.error('Image analysis error:', err);
    return res.status(500).json({ error: 'Image analysis failed' });
  }
});

export default router;
