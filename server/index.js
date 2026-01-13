const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();


const app = express();
const PORT = process.env.PORT || 5002;

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pathfinder')
.then(() => {
  console.log('✅ Connected to MongoDB');
})
.catch((error) => {
  console.error('❌ MongoDB connection error:', error);
  process.exit(1);
});

// Middleware
app.use(cors());
app.use(express.json());


// Rate limiting for general routes
const rateLimit = require('express-rate-limit');
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again later.' }
});

app.use(generalLimiter);

// ✅ Mount routes
const directionsRouter = require('./routes/directions');
const authRouter = require('./routes/auth');
const geocodeRouter = require('./routes/geocode');

app.use('/api/directions', directionsRouter);
app.use('/api/auth', authRouter);
app.use('/api/geocode', geocodeRouter);

// Root route
app.get('/', (req, res) => {
  console.log('🌐 Root endpoint "/" hit');
  res.send('🚀 Pathfinder Backend is Running!');
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// Main POST route (legacy - now handled by directions router)
app.post('/api/route', async (req, res) => {
  const { originCoords, destCoords } = req.body;

  console.log(`📍 Received route request:`);
  console.log(`   → Origin:      ${originCoords}`);
  console.log(`   → Destination: ${destCoords}`);

  try {
    const response = await axios.post(
      'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
      {
        coordinates: [originCoords, destCoords],
      },
      {
        headers: {
          Authorization: process.env.ORS_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    const route = response.data;
    const distance = route.features[0].properties.summary.distance;
    const duration = route.features[0].properties.summary.duration;

    console.log(`✅ Route fetched successfully!`);
    console.log(`   → Distance: ${(distance / 1000).toFixed(2)} km`);
    console.log(`   → Duration: ${(duration / 60).toFixed(2)} min`);

    res.json({ distance, duration, geometry: route.features[0].geometry });
  } catch (error) {
    console.error('❌ Route calculation failed:', error.message);
    res.status(500).json({ error: 'Failed to calculate route' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Pathfinder Backend is Running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Database: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
});
