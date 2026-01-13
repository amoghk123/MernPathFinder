require('dotenv').config();
console.log("Loaded ORS_API_KEY:", process.env.ORS_API_KEY); // should print actual key
const express = require('express');
const axios = require('axios');
const { optionalAuth } = require('../middleware/auth');
const router = express.Router();

const ORS_API_KEY = process.env.ORS_API_KEY;
console.log("Loaded ORS_API_KEY:", ORS_API_KEY);

const geocode = async (place) => {
  try {
    // Check if the input is already coordinates (lat,lng format)
    const coordMatch = place.match(/^(-?\d+\.?\d*),(-?\d+\.?\d*)$/);
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1]);
      const lng = parseFloat(coordMatch[2]);
      
      // Validate coordinate ranges
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new Error(`Invalid coordinates: ${place}`);
      }
      
      return [lng, lat]; // Return as [longitude, latitude] for ORS API
    }
    
    // If not coordinates, geocode the place name
    const response = await axios.get(`https://api.openrouteservice.org/geocode/search`, {
      params: { api_key: ORS_API_KEY, text: place },
    });
    
    if (!response.data.features || response.data.features.length === 0) {
      throw new Error(`No results found for: ${place}`);
    }
    
    const [lon, lat] = response.data.features[0].geometry.coordinates;
    return [lon, lat];
  } catch (error) {
    console.error(`Geocoding error for "${place}":`, error.message);
    throw new Error(`Could not find location: ${place}`);
  }
};

// Enhanced route with authentication checks
router.post('/', optionalAuth, async (req, res) => {
  const { coordinates, useGPS, hasStops } = req.body;
  const isAuthenticated = !!req.user;

  // Check if user is trying to use GPS without authentication
  if (useGPS && !isAuthenticated) {
    return res.status(401).json({ 
      error: 'GPS location feature requires authentication. Please login to use this feature.',
      requiresAuth: true 
    });
  }

  // Check if user is trying to use stops without authentication
  if (hasStops && !isAuthenticated) {
    return res.status(401).json({ 
      error: 'Adding stops requires authentication. Please login to use this feature.',
      requiresAuth: true 
    });
  }

  if (!coordinates || coordinates.length < 2) {
    return res.status(400).json({ error: 'At least origin and destination coordinates are required.' });
  }

  try {
    const routeResponse = await axios.post(
      'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
      {
        coordinates: coordinates,
      },
      {
        headers: {
          Authorization: ORS_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    // Validate the route response
    if (!routeResponse.data || !routeResponse.data.features || routeResponse.data.features.length === 0) {
      throw new Error('No route found between the specified locations');
    }

    // Add user info to response if authenticated
    const response = {
      ...routeResponse.data,
      userInfo: isAuthenticated ? {
        username: req.user.username,
        email: req.user.email
      } : null
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching directions:', error.response?.data || error.message);
    
    let errorMessage = 'Routing failed';
    if (error.message) {
      errorMessage = error.message;
    } else if (error.response?.data?.error) {
      errorMessage = error.response.data.error;
    }
    
    res.status(500).json({
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});

// Keep the GET route for backward compatibility (manual entry only)
router.get('/', optionalAuth, async (req, res) => {
  const { origin, destination } = req.query;
  const isAuthenticated = !!req.user;

  if (!origin || !destination) {
    return res.status(400).json({ error: 'Origin and destination are required.' });
  }

  try {
    const [originCoords, destinationCoords] = await Promise.all([
      geocode(origin),
      geocode(destination),
    ]);

    const routeResponse = await axios.post(
      'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
      {
        coordinates: [originCoords, destinationCoords],
      },
      {
        headers: {
          Authorization: ORS_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    // Validate the route response
    if (!routeResponse.data || !routeResponse.data.features || routeResponse.data.features.length === 0) {
      throw new Error('No route found between the specified locations');
    }

    // Add user info to response if authenticated
    const response = {
      ...routeResponse.data,
      userInfo: isAuthenticated ? {
        username: req.user.username,
        email: req.user.email
      } : null
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching directions:', error.response?.data || error.message);
    
    let errorMessage = 'Routing failed';
    if (error.message) {
      errorMessage = error.message;
    } else if (error.response?.data?.error) {
      errorMessage = error.response.data.error;
    }
    
    res.status(500).json({
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});

module.exports = router;
