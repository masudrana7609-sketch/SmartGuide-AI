import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import recommendationsRoutes from './routes/recommendations.js';
import imageAnalysisRoutes from './routes/imageAnalysis.js';
import budgetRoutes from './routes/budget.js';
import restaurantScoutRoutes from './routes/restaurantScout.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/recommendations', recommendationsRoutes);
app.use('/api/image-analysis', imageAnalysisRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api/restaurant-scout', restaurantScoutRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`SmartGuide AI backend running on port ${PORT}`);
});
