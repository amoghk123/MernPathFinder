const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SavedPlace = require('../models/SavedPlace');
const { authenticateToken } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: { error: 'Too many authentication attempts, please try again later.' }
});

// Register new user
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ 
        error: 'Username, email, and password are required.' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Password must be at least 6 characters long.' 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ 
        error: 'User with this email or username already exists.' 
      });
    }

    // Create new user
    const user = new User({
      username,
      email,
      password
    });

    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: user.toJSON()
    });

  } catch (error) {
    console.error('Registration error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login user
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email and password are required.' 
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(401).json({ 
        error: 'Invalid email or password.' 
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ 
        error: 'Account is deactivated. Please contact support.' 
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({ 
        error: 'Invalid email or password.' 
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: user.toJSON()
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user profile (protected route)
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    res.json({
      user: req.user.toJSON()
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile (protected route)
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { username, email } = req.body;
    const updates = {};

    if (username) {
      // Check if username is already taken
      const existingUser = await User.findOne({ 
        username, 
        _id: { $ne: req.user._id } 
      });
      
      if (existingUser) {
        return res.status(400).json({ 
          error: 'Username is already taken.' 
        });
      }
      updates.username = username;
    }

    if (email) {
      // Check if email is already taken
      const existingUser = await User.findOne({ 
        email: email.toLowerCase(), 
        _id: { $ne: req.user._id } 
      });
      
      if (existingUser) {
        return res.status(400).json({ 
          error: 'Email is already taken.' 
        });
      }
      updates.email = email.toLowerCase();
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser.toJSON()
    });

  } catch (error) {
    console.error('Profile update error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Change password (protected route)
router.put('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        error: 'Current password and new password are required.' 
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ 
        error: 'New password must be at least 6 characters long.' 
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await req.user.comparePassword(currentPassword);
    
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ 
        error: 'Current password is incorrect.' 
      });
    }

    // Update password
    req.user.password = newPassword;
    await req.user.save();

    res.json({
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout (client-side token removal)
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // In a more sophisticated setup, you might want to blacklist the token
    // For now, we'll just return a success message
    res.json({
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Development only - View all users (remove in production)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json({
      count: users.length,
      users: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ===== SAVED PLACES ROUTES =====

// Save a place
router.post('/save-place', authenticateToken, async (req, res) => {
  try {
    const { name, fullName, address, city, state, country, coordinates, type, description } = req.body;

    if (!name || !fullName || !coordinates) {
      return res.status(400).json({ 
        error: 'Name, full name, and coordinates are required.' 
      });
    }

    // Check if place is already saved by this user
    const existingPlace = await SavedPlace.findOne({
      userId: req.user._id,
      name: name,
      'coordinates.0': coordinates[0],
      'coordinates.1': coordinates[1]
    });

    if (existingPlace) {
      return res.status(400).json({ 
        error: 'This place is already saved.' 
      });
    }

    // Create new saved place
    const savedPlace = new SavedPlace({
      userId: req.user._id,
      name,
      fullName,
      address: address || '',
      city: city || '',
      state: state || '',
      country: country || '',
      coordinates,
      type: type || 'place',
      description: description || ''
    });

    await savedPlace.save();

    res.status(201).json({
      message: 'Place saved successfully',
      savedPlace: savedPlace.toJSON()
    });

  } catch (error) {
    console.error('Save place error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: errors.join(', ') });
    }
    
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's saved places
router.get('/saved-places', authenticateToken, async (req, res) => {
  try {
    const savedPlaces = await SavedPlace.find({ userId: req.user._id })
      .sort({ savedAt: -1 });

    res.json({
      count: savedPlaces.length,
      savedPlaces: savedPlaces.map(place => place.toJSON())
    });

  } catch (error) {
    console.error('Get saved places error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a saved place
router.delete('/saved-places/:placeId', authenticateToken, async (req, res) => {
  try {
    const { placeId } = req.params;

    const savedPlace = await SavedPlace.findOneAndDelete({
      _id: placeId,
      userId: req.user._id
    });

    if (!savedPlace) {
      return res.status(404).json({ 
        error: 'Saved place not found.' 
      });
    }

    res.json({
      message: 'Place removed from saved places',
      deletedPlace: savedPlace.toJSON()
    });

  } catch (error) {
    console.error('Delete saved place error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check if a place is saved by user
router.get('/saved-places/check/:placeId', authenticateToken, async (req, res) => {
  try {
    const { placeId } = req.params;

    const savedPlace = await SavedPlace.findOne({
      _id: placeId,
      userId: req.user._id
    });

    res.json({
      isSaved: !!savedPlace,
      savedPlace: savedPlace ? savedPlace.toJSON() : null
    });

  } catch (error) {
    console.error('Check saved place error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router; 