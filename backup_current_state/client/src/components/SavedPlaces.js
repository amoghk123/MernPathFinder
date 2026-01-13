import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const SavedPlaces = ({ darkMode, onClose, onSelectPlace, isOpen }) => {
  const { savedPlaces, deleteSavedPlace, user } = useAuth();
  
  const [deletingId, setDeletingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredPlaces, setFilteredPlaces] = useState([]);

  // Filter places based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredPlaces(savedPlaces);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = savedPlaces.filter(place => 
      place.fullName?.toLowerCase().includes(query) ||
      place.name?.toLowerCase().includes(query) ||
      place.address?.toLowerCase().includes(query) ||
      place.city?.toLowerCase().includes(query) ||
      place.state?.toLowerCase().includes(query) ||
      place.country?.toLowerCase().includes(query)
    );
    
    setFilteredPlaces(filtered);
  }, [searchQuery, savedPlaces]);

  const handleDeletePlace = async (placeId) => {
    setDeletingId(placeId);
    try {
      const result = await deleteSavedPlace(placeId);
      if (!result.success) {
        console.error('Failed to delete place:', result.error);
      }
    } catch (error) {
      console.error('Delete error:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSelectPlace = (place) => {
    if (onSelectPlace) {
      onSelectPlace(place);
    }
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  // If not open, don't render anything
  if (!isOpen) {
    return null;
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999999
    }}>
      <div style={{
        width: '500px',
        maxHeight: '70vh',
        background: darkMode ? '#333' : '#fff',
        borderRadius: '10px',
        padding: '20px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
        overflow: 'auto'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          borderBottom: `1px solid ${darkMode ? '#555' : '#eee'}`,
          paddingBottom: '10px'
        }}>
          <h2 style={{
            margin: 0,
            color: darkMode ? '#fff' : '#333',
            fontSize: '18px'
          }}>
            Saved Places ({savedPlaces.length})
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: darkMode ? '#fff' : '#333'
            }}
          >
            ✕
          </button>
        </div>

        {/* Search */}
        <div style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Search saved places..."
            value={searchQuery}
            onChange={handleSearchChange}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '5px',
              border: `1px solid ${darkMode ? '#555' : '#ddd'}`,
              background: darkMode ? '#444' : '#fff',
              color: darkMode ? '#fff' : '#333'
            }}
          />
        </div>

        {/* Content */}
        <div style={{ maxHeight: '400px', overflow: 'auto' }}>
          {filteredPlaces.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: darkMode ? '#ccc' : '#666'
            }}>
              <div style={{ fontSize: '40px', marginBottom: '10px' }}>🔖</div>
              <h3 style={{ margin: '0 0 10px 0', color: darkMode ? '#fff' : '#333' }}>
                {searchQuery ? 'No matches found' : 'No saved places yet'}
              </h3>
              <p style={{ margin: 0 }}>
                {searchQuery ? `No saved places match "${searchQuery}"` : 'Save places you like to access them quickly later'}
              </p>
            </div>
          ) : (
            <div>
              {filteredPlaces.map((place) => (
                <div
                  key={place._id}
                  style={{
                    padding: '15px',
                    marginBottom: '10px',
                    background: darkMode ? '#444' : '#f9f9f9',
                    borderRadius: '8px',
                    border: `1px solid ${darkMode ? '#555' : '#eee'}`,
                    cursor: 'pointer'
                  }}
                  onClick={() => handleSelectPlace(place)}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start'
                  }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{
                        margin: '0 0 5px 0',
                        color: darkMode ? '#fff' : '#333',
                        fontSize: '14px'
                      }}>
                        {place.fullName}
                      </h4>
                      <p style={{
                        margin: '0 0 5px 0',
                        color: darkMode ? '#ccc' : '#666',
                        fontSize: '12px'
                      }}>
                        {place.address}
                      </p>
                      <div style={{
                        fontSize: '11px',
                        color: darkMode ? '#999' : '#888'
                      }}>
                        📍 {place.city}, {place.state} | 🌍 {place.country}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePlace(place._id);
                      }}
                      disabled={deletingId === place._id}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '16px',
                        color: '#ff6b6b',
                        marginLeft: '10px'
                      }}
                    >
                      {deletingId === place._id ? '⏳' : '🗑️'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SavedPlaces; 