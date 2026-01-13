const express = require('express');
const axios = require('axios');
const router = express.Router();

// Geocode search endpoint
router.get('/search', async (req, res) => {
  const { text, size = 5 } = req.query;

  console.log('🔍 Geocode search request:', { text, size });

  if (!text) {
    console.error('❌ Missing text parameter');
    return res.status(400).json({ error: 'Text parameter is required' });
  }

  try {
    console.log('🌐 Making request to ORS with API key:', process.env.ORS_API_KEY ? 'Present' : 'Missing');
    
    const response = await axios.get('https://api.openrouteservice.org/geocode/search', {
      params: {
        api_key: process.env.ORS_API_KEY,
        text,
        size
      }
    });

    console.log('✅ ORS response received, features count:', response.data.features?.length || 0);
    res.json(response.data);
  } catch (error) {
    console.error('❌ Error fetching from ORS:', error.message);
    console.error('❌ Full error:', error.response?.data || error);
    res.status(500).json({ 
      error: 'Failed to fetch from OpenRouteService',
      details: error.message,
      orsResponse: error.response?.data
    });
  }
});

// Reverse geocoding endpoint
router.get('/reverse', async (req, res) => {
  const { point, size = 1 } = req.query;

  if (!point) {
    return res.status(400).json({ error: 'Point parameter is required' });
  }

  try {
    const response = await axios.get('https://api.openrouteservice.org/geocode/reverse', {
      params: {
        api_key: process.env.ORS_API_KEY,
        point,
        size
      }
    });

    res.json(response.data);
  } catch (error) {
    console.error('Error fetching reverse geocode from ORS:', error.message);
    res.status(500).json({ error: 'Failed to fetch reverse geocode from OpenRouteService' });
  }
});

// Directions endpoint
router.post('/directions', async (req, res) => {
  const { coordinates, profile = 'driving-car' } = req.body;

  if (!coordinates || coordinates.length < 2) {
    return res.status(400).json({ error: 'At least origin and destination coordinates are required' });
  }

  try {
    const response = await axios.post('https://api.openrouteservice.org/v2/directions/' + profile + '/geojson', {
      coordinates: coordinates,
      instructions: true,
      geometry: true
    }, {
      headers: {
        'Authorization': process.env.ORS_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    res.json(response.data);
  } catch (error) {
    console.error('Error fetching directions from ORS:', error.message);
    res.status(500).json({ error: 'Failed to fetch directions from OpenRouteService' });
  }
});

module.exports = router; 