const mongoose = require('mongoose');

const savedPlaceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  address: {
    type: String,
    default: ''
  },
  city: {
    type: String,
    default: ''
  },
  state: {
    type: String,
    default: ''
  },
  country: {
    type: String,
    default: ''
  },
  coordinates: {
    type: [Number],
    required: true
  },
  type: {
    type: String,
    default: 'place'
  },
  description: {
    type: String,
    default: ''
  },
  savedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
savedPlaceSchema.index({ userId: 1, name: 1 });
savedPlaceSchema.index({ userId: 1, savedAt: -1 });

module.exports = mongoose.model('SavedPlace', savedPlaceSchema); 