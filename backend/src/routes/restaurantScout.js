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

// Single Gemini call: identify restaurant AND generate recommendations together
async function analyzeAndRecommend(base64Image, mimeType, hint, googleData) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const hintText = hint ? `\nThe user says this is: "${hint}"` : '';

  const reviewsText = googleData?.reviews?.length
    ? `Recent Google Reviews (${googleData.rating}/5 stars, ${googleData.total_reviews} total reviews):\n` +
      googleData.reviews
        .map((r, i) => `Review ${i + 1} (${r.rating}/5, ${r.relative_time}): "${r.text}"`)
        .join('\n')
    : '';

  const prompt = `You are a food expert and restaurant critic. Analyze this image carefully.${hintText}

${reviewsText ? reviewsText + '\n' : ''}
IMPORTANT: If this is a menu image, read every single food and drink item name that is visible — do not skip any. Extract names even if price or description is not visible.

Reply with ONLY valid JSON (no markdown, no extra text):
{
  "restaurant_name": "restaurant name from signage/branding, or best guess",
  "location": "city and country if visible, or null",
  "cuisine_type": "type of cuisine",
  "confidence": "high/medium/low",
  "is_menu": true or false,
  "menu_items": [
    {"name": "exact item name as written on the menu", "price": "price if visible or null", "category": "food/drink/dessert"}
  ],
  "recommendations": {
    "overall_vibe": "1-2 sentences about the restaurant atmosphere and style",
    "google_summary": "${reviewsText ? 'summarize what reviewers consistently love' : 'your expert take on this cuisine and restaurant type'}",
    "must_try_dishes": [
      {"name": "dish name", "reason": "why this is a must-try", "price": "price if visible or null"}
    ],
    "must_try_drinks": [
      {"name": "drink name", "reason": "why recommended", "price": "price if visible or null"}
    ],
    "insider_tips": ["tip 1", "tip 2", "tip 3"],
    "avoid": ["thing to avoid if any, or empty array"],
    "best_for": "e.g. date night, quick lunch, group celebration",
    "price_range": "budget/moderate/upscale"
  }
}

Rules:
- menu_items: list EVERY food and drink item name visible in the image. If it is a menu, extract all of them.
- Recommend 3-5 must-try dishes and 2-3 drinks based on what you see or your expertise.
- For confidence: high = name clearly visible, medium = partially visible or inferred, low = unclear.`;

  const result = await model.generateContent([
    { inlineData: { data: base64Image, mimeType } },
    prompt,
  ]);

  const text = result.response.text();
  console.log('Gemini raw response (first 300 chars):', text.slice(0, 300));

  // Strip markdown fences and thinking tags, then extract the outermost JSON object
  const stripped = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in Gemini response');
  const parsed = JSON.parse(stripped.slice(start, end + 1));
  console.log('Parsed menu_items count:', parsed.menu_items?.length ?? 0);
  return parsed;
}

async function fetchGoogleReviews(restaurantName, location) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return null;

  try {
    const searchQuery = location ? `${restaurantName} ${location}` : restaurantName;

    const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.rating,places.userRatingCount',
      },
      body: JSON.stringify({ textQuery: searchQuery, maxResultCount: 1 }),
    });

    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const place = searchData.places?.[0];
    if (!place) return null;

    const detailRes = await fetch(`https://places.googleapis.com/v1/${place.id}`, {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'reviews,rating,userRatingCount,displayName,priceLevel',
      },
    });

    if (!detailRes.ok) return null;
    const detail = await detailRes.json();

    return {
      place_name: detail.displayName?.text || restaurantName,
      rating: detail.rating || null,
      total_reviews: detail.userRatingCount || 0,
      price_level: detail.priceLevel || null,
      reviews: (detail.reviews || []).slice(0, 5).map((r) => ({
        text: r.text?.text || '',
        rating: r.rating,
        relative_time: r.relativePublishTimeDescription,
      })),
    };
  } catch (err) {
    console.error('Google Places error:', err.message);
    return null;
  }
}

// POST /api/restaurant-scout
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

    let googleData = null;
    if (hint) {
      console.log('Restaurant Scout: fetching Google reviews from hint...');
      googleData = await fetchGoogleReviews(hint, null);
    }

    console.log('Restaurant Scout: analyzing image with Gemini...');
    let data;
    try {
      data = await analyzeAndRecommend(base64Image, req.file.mimetype, hint, googleData);
      console.log('Restaurant Scout: identified as', data.restaurant_name);
    } catch (err) {
      console.error('Analysis error:', err.message);
      const isQuota = err.message?.includes('429') || err.message?.includes('quota');
      return res.status(503).json({
        error: isQuota
          ? 'Daily AI quota reached. Free quota resets at midnight PT — please try again later.'
          : 'Could not read the image. Please try again.',
      });
    }

    if (!googleData && data.restaurant_name && data.confidence !== 'low') {
      console.log('Restaurant Scout: fetching Google reviews...');
      googleData = await fetchGoogleReviews(data.restaurant_name, data.location);
      console.log(googleData ? `Got ${googleData.reviews.length} reviews` : 'No Google reviews (no API key or not found)');
    }

    return res.json({
      restaurant: {
        restaurant_name: data.restaurant_name,
        location: data.location,
        cuisine_type: data.cuisine_type,
        confidence: data.confidence,
        is_menu: data.is_menu,
        menu_items: data.menu_items || [],
      },
      google_data: googleData,
      recommendations: data.recommendations,
      currency: prefs.currency,
      has_google_reviews: !!googleData,
    });
  } catch (err) {
    console.error('Restaurant scout error:', err);
    return res.status(500).json({ error: 'Analysis failed. Please try again.' });
  }
});

export default router;
