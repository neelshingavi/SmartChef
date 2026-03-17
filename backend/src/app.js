require('dotenv').config();
const express = require('express');
const cors = require('cors');
const errorHandler = require('./middlewares/errorHandler');

// Route imports
const recipeRoutes = require('./routes/recipeRoutes');
const batchRoutes = require('./routes/batchRoutes');

const app = express();

// ── Middleware ─────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// ── Health check ──────────────────────────────────────────
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'smartchef-backend', timestamp: new Date().toISOString() });
});

// ── API Routes ────────────────────────────────────────────
app.use('/api/recipes', recipeRoutes);
app.use('/api/batches', batchRoutes);

// Scale recipe shortcut (maps to recipe route)
app.post('/api/scale-recipe', require('./middlewares/validate')(require('./models/validators').scaleRecipeSchema), require('./controllers/recipeController').scaleRecipe);

// ── 404 fallback ──────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// ── Error handler ─────────────────────────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 SmartChef Backend running on http://localhost:${PORT}`);
});

module.exports = app;
