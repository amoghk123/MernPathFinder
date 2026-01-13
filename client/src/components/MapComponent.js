import React, { useRef, useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Polygon, Popup, useMapEvents, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import Loader from './Loader';
import L from 'leaflet';
import { FaSyncAlt, FaUser, FaSignOutAlt } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { AnimatePresence } from 'framer-motion';
import SavedPlaces from './SavedPlaces';
import { DateTime } from 'luxon';
import { formatInTimeZone } from 'date-fns-tz';

const CustomMapEvents = ({ setWaypoints }) => {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setWaypoints((prev) => [...prev, [lat, lng]]);
    },
  });
  return null;
};

const AnimatedPolyline = ({ positions }) => {
  const [animatedCoords, setAnimatedCoords] = useState([]);
  const indexRef = useRef(0);

  useEffect(() => {
    if (!positions || positions.length === 0) return;
    setAnimatedCoords([]);
    indexRef.current = 0;

    const interval = setInterval(() => {
      indexRef.current += 20;
      if (indexRef.current >= positions.length) {
        setAnimatedCoords(positions);
        clearInterval(interval);
        return;
      }
      setAnimatedCoords(positions.slice(0, indexRef.current));
    }, 10);

    return () => clearInterval(interval);
  }, [positions]);

  return <Polyline positions={animatedCoords} pathOptions={{ color: '#6c5ce7', weight: 6, className: 'glow-route' }} />;
};

// Custom component to position route info on the route
const RouteInfoBox = ({ distance, duration, routeCoords }) => {
  if (!distance || !duration || !routeCoords || routeCoords.length === 0) return null;
  
  // Calculate midpoint of the route for positioning
  const midIndex = Math.floor(routeCoords.length / 2);
  const midPoint = routeCoords[midIndex];
  
  return (
    <div style={{
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(0,0,0,0.1)',
      borderRadius: '8px',
      padding: '0.5rem 0.75rem',
      boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      fontSize: '0.85rem',
      fontWeight: '600',
      color: '#333',
      minWidth: '120px',
      justifyContent: 'center',
      pointerEvents: 'none' // Prevent interaction with the overlay
    }}>
      <span style={{ fontSize: '1rem' }}>🚗</span>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.9rem', fontWeight: '700', color: '#ff6b35' }}>
          {duration}
        </div>
        <div style={{ fontSize: '0.8rem', color: '#666' }}>
          {distance}
        </div>
      </div>
    </div>
  );
};

// Navigation Overlay Component
const NavigationOverlay = ({ 
  isNavigating, 
  navigationData, 
  currentStep, 
  distanceToNextTurn, 
  eta, 
  onStopNavigation 
}) => {
  if (!isNavigating || !navigationData) return null;

  const currentInstruction = navigationData.instructions[currentStep];
  const totalSteps = navigationData.instructions.length;
  const progress = ((currentStep + 1) / totalSteps) * 100;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.7)',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'Roboto, sans-serif'
    }}>
      {/* Top Bar with Stop Button and ETA */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '80px',
        background: 'rgba(0,0,0,0.8)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0 20px',
        zIndex: 10000
      }}>
        {/* Left - ETA and Distance */}
        <div style={{
          color: 'white',
          display: 'flex',
          flexDirection: 'column',
          gap: '5px'
        }}>
          <div style={{
            fontSize: '1.2rem',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <span>⏱️</span>
            <span>{eta || 'Calculating...'}</span>
          </div>
          <div style={{
            fontSize: '1rem',
            color: '#ccc',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <span>📍</span>
            <span>{distanceToNextTurn}m to next turn</span>
          </div>
        </div>

        {/* Right - Stop Button */}
        <button
          onClick={onStopNavigation}
          style={{
            background: 'linear-gradient(135deg, #ff6b6b, #ee5a52)',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            padding: '12px 24px',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 15px rgba(255,107,107,0.3)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
          }}
        >
          <span>🛑</span>
          Stop Navigation
        </button>
      </div>

      {/* Main Navigation Content */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '100px 20px 20px 20px'
      }}>
        {/* Current Instruction */}
        <div style={{
          background: 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '30px',
          maxWidth: '500px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}>
          {/* Turn Icon */}
          <div style={{
            fontSize: '4rem',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'center'
          }}>
            {currentInstruction?.maneuver?.type === 'turn' ? '🔄' : 
             currentInstruction?.maneuver?.type === 'straight' ? '➡️' :
             currentInstruction?.maneuver?.type === 'roundabout' ? '🔄' :
             currentInstruction?.maneuver?.type === 'exit' ? '↗️' :
             currentInstruction?.maneuver?.type === 'merge' ? '↘️' :
             currentInstruction?.maneuver?.type === 'continue' ? '➡️' : '🧭'}
          </div>

          {/* Instruction Text */}
          <div style={{
            fontSize: '1.5rem',
            fontWeight: '600',
            color: '#333',
            marginBottom: '15px',
            lineHeight: '1.4'
          }}>
            {currentInstruction?.instruction || 'Continue straight'}
          </div>

          {/* Distance to Turn */}
          <div style={{
            fontSize: '1.2rem',
            color: '#666',
            marginBottom: '20px'
          }}>
            {distanceToNextTurn > 0 ? `${distanceToNextTurn}m` : 'Arriving'}
          </div>

          {/* Progress Bar */}
          <div style={{
            width: '100%',
            height: '8px',
            background: '#eee',
            borderRadius: '4px',
            overflow: 'hidden',
            marginBottom: '15px'
          }}>
            <div style={{
              width: `${progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #00b894, #00a085)',
              borderRadius: '4px',
              transition: 'width 0.3s ease'
            }} />
          </div>

          {/* Progress Text */}
          <div style={{
            fontSize: '0.9rem',
            color: '#888'
          }}>
            Step {currentStep + 1} of {totalSteps}
          </div>
        </div>
      </div>
    </div>
  );
};

const MapComponent = ({ darkMode, setDarkMode, showAuthPage, setShowAuthPage, showSavedPlaces, setShowSavedPlaces }) => {
  const { user, isAuthenticated, logout, savePlace, savedPlaces } = useAuth();
  
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [routeCoords, setRouteCoords] = useState([]);
  const [routeData, setRouteData] = useState(null);
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState('');
  const [waypoints, setWaypoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const mapRef = useRef();
  const [userLocation, setUserLocation] = useState(null);
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);
  const [mapTheme, setMapTheme] = useState('streets');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isMapFlying, setIsMapFlying] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [navigationData, setNavigationData] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [distanceToNextTurn, setDistanceToNextTurn] = useState(0);
  const [eta, setEta] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [placeInfo, setPlaceInfo] = useState(null);

  const [placeBoundary, setPlaceBoundary] = useState(null);
  const [stops, setStops] = useState([]);
  const [newStop, setNewStop] = useState('');
  const [showStopInput, setShowStopInput] = useState(false);
  const [stopSuggestions, setStopSuggestions] = useState([]);
  const [showStopSuggestions, setShowStopSuggestions] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [showInfoSidebar, setShowInfoSidebar] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [homeLocation, setHomeLocation] = useState(() => {
    const saved = localStorage.getItem('homeLocation');
    return saved ? JSON.parse(saved) : null;
  });
  const [workLocation, setWorkLocation] = useState(() => {
    const saved = localStorage.getItem('workLocation');
    return saved ? JSON.parse(saved) : null;
  });
  const [recentSearches, setRecentSearches] = useState(() => {
    const saved = localStorage.getItem('recentSearches');
    return saved ? JSON.parse(saved) : [];
  });
  const [popularPlaces] = useState([
    'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
    'New York', 'London', 'Paris', 'Tokyo', 'Sydney', 'Toronto', 'Dubai', 'Singapore', 'Hong Kong', 'Bangkok'
  ]);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const tileLayerUrls = {
    streets: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  };

  // Fuzzy search utilities
  const calculateLevenshteinDistance = (str1, str2) => {
    const matrix = [];
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[str2.length][str1.length];
  };

  const calculateSimilarity = (str1, str2) => {
    const distance = calculateLevenshteinDistance(str1.toLowerCase(), str2.toLowerCase());
    const maxLength = Math.max(str1.length, str2.length);
    return 1 - (distance / maxLength);
  };

  const findSimilarPlaces = (query, places, threshold = 0.6) => {
    if (!query.trim()) return [];
    
    const similarPlaces = places
      .map(place => ({
        name: place,
        similarity: calculateSimilarity(query, place)
      }))
      .filter(place => place.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5)
      .map(place => place.name);
    
    return similarPlaces;
  };

  const getSearchSuggestions = (query) => {
    if (!query.trim()) return [];
    
    const suggestions = [];
    
    // Add search history matches
    const historyMatches = searchHistory
      .filter(item => item.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 3);
    suggestions.push(...historyMatches);
    
    // Add popular places matches
    const popularMatches = popularPlaces
      .filter(place => place.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 3);
    suggestions.push(...popularMatches);
    
    // Add fuzzy matches for typos
    const fuzzyMatches = findSimilarPlaces(query, popularPlaces, 0.5);
    suggestions.push(...fuzzyMatches);
    
    // Remove duplicates and limit results
    return [...new Set(suggestions)].slice(0, 8);
  };

  const getRoute = async () => {
    if (!origin || !destination) {
      alert('Please enter both origin and destination.');
      return;
    }
    setLoading(true);
    setAuthMessage('');
    
    try {
      // Build coordinates array with stops
      const coordinates = [];
      
      // Add origin
      if (isLatLng(origin)) {
        const [lat, lng] = origin.split(',').map(Number);
        coordinates.push([lng, lat]);
      } else {
        const originCoords = await geocodePlace(origin);
        coordinates.push(originCoords);
      }
      
      // Add stops
      for (const stop of stops) {
        if (isLatLng(stop.coordinates)) {
          coordinates.push(stop.coordinates);
        } else {
          const stopCoords = await geocodePlace(stop.name);
          coordinates.push(stopCoords);
        }
      }
      
      // Add destination
      if (isLatLng(destination)) {
        const [lat, lng] = destination.split(',').map(Number);
        coordinates.push([lng, lat]);
      } else {
        const destCoords = await geocodePlace(destination);
        coordinates.push(destCoords);
      }

      const requestData = {
        coordinates: coordinates,
        useGPS: !!userLocation,
        hasStops: stops.length > 0
      };

      const res = await axios.post(`http://localhost:5001/api/directions`, requestData);

      // Validate response structure
      if (!res.data || !res.data.features || !res.data.features[0]) {
        throw new Error('Invalid response structure from server');
      }

      const features = res.data.features[0];
      
      // Validate features structure
      if (!features.geometry || !features.geometry.coordinates || !features.properties || !features.properties.summary) {
        throw new Error('Invalid route data structure');
      }

      const coords = features.geometry.coordinates.map(coord => [coord[1], coord[0]]);
      setRouteCoords(coords);
      setRouteData(res.data); // Store the full route data for navigation

      const distKm = features.properties.summary.distance / 1000;
      const durMin = features.properties.summary.duration / 60;

      setDistance(`${distKm.toFixed(2)} km`);
      const hours = Math.floor(durMin / 60);
      const minutes = Math.round(durMin % 60);
      setDuration(`${hours}h ${minutes}m`);

      if (mapRef.current && coords.length > 0) {
        mapRef.current.fitBounds(coords);
      }
    } catch (err) {
      console.error("Error fetching route:", err);
      console.error("Response data:", err.response?.data);
      
      // Handle authentication errors
      if (err.response?.status === 401 && err.response?.data?.requiresAuth) {
        setAuthMessage(err.response.data.error);
        return;
      }
      
      let errorMessage = 'Failed to fetch route. ';
      if (err.response?.data?.error) {
        errorMessage += err.response.data.error;
      } else if (err.message) {
        errorMessage += err.message;
      } else {
        errorMessage += 'Please check your inputs and try again.';
      }
      
      alert(errorMessage);
    }
    setLoading(false);
  };

  const geocodePlace = async (place) => {
    console.log("🔍 Geocoding place:", place);
    
    try {
      // If place is already coordinates, return them
      if (isLatLng(place)) {
        console.log("📍 Place is already coordinates:", place);
        return Array.isArray(place) ? place : place.split(',').map(Number);
      }
      
      console.log("🌐 Making request to:", `http://localhost:5001/api/geocode/search?text=${encodeURIComponent(place)}`);
      
      const res = await axios.get('http://localhost:5001/api/geocode/search', {
        params: { 
          text: place,
          size: 1
        },
      });
      
      console.log("📍 Geocode API response:", res.data);
      
      if (!res.data.features || res.data.features.length === 0) {
        console.error("❌ No features found in response");
        throw new Error(`Could not find location: ${place}`);
      }
      
      const coordinates = res.data.features[0].geometry.coordinates;
      console.log("✅ Geocoding successful, coordinates:", coordinates);
      
      return coordinates;
    } catch (error) {
      console.error("🚨 Error in geocodePlace:", error.message);
      console.error("🚨 Full error:", error);
      throw new Error(`Geocoding failed for: ${place}`);
    }
  };

  const addStop = async (stopName) => {
    if (!stopName.trim()) return;
    
    if (!isAuthenticated) {
      setAuthMessage('Adding stops requires authentication. Please login to use this feature.');
      return;
    }
    
    try {
      const stopCoords = await geocodePlace(stopName);
      const newStop = {
        name: stopName,
        coordinates: stopCoords,
        displayName: stopName
      };
      
      setStops(prev => [...prev, newStop]);
      setNewStop('');
      setShowStopInput(false);
      setShowStopSuggestions(false);
    } catch (error) {
      alert(`Could not add stop: ${error.message}`);
    }
  };

  const removeStop = (index) => {
    setStops(prev => prev.filter((_, i) => i !== index));
  };

  const handleStopSearch = async (query) => {
    if (!query.trim()) {
      setStopSuggestions([]);
      setShowStopSuggestions(false);
      return;
    }

    try {
      const res = await axios.get('http://localhost:5001/api/geocode/search', {
        params: { 
          text: query,
          size: 5
        },
      });
      
      const suggestions = res.data.features.map(f => ({
        label: f.properties.label,
        coords: f.geometry.coordinates,
      }));
      
      setStopSuggestions(suggestions);
      setShowStopSuggestions(true);
    } catch (error) {
      setStopSuggestions([]);
    }
  };

  const resetMap = () => {
    setOrigin('');
    setDestination('');
    setRouteCoords([]);
    setDistance('');
    setDuration('');
    setWaypoints([]);
    setSearchQuery('');
    setSearchResults([]);
    setShowSearchResults(false);
    setShowInfoSidebar(false);
    setPlaceInfo(null);
    setPlaceBoundary(null);
    setSelectedPlace(null);
    setStops([]);
    setShowStopInput(false);
    setNewStop('');
    setShowStopSuggestions(false);
  };

  const fetchSuggestions = async (query, setter) => {
    if (!query) return setter([]);
    try {
      const res = await axios.get('http://localhost:5001/api/geocode/search', {
        params: { text: query },
      });
      setter(res.data.features.map(f => ({
        label: f.properties.label,
        coords: f.geometry.coordinates,
      })));
    } catch (e) {
      setter([]);
    }
  };

  const searchPlaces = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    try {
      // First, try the exact query
      let results = await performSearch(query);
      
      // If no results or very few results, try fuzzy search
      if (results.length < 3) {
        console.log('🔍 Few results found, trying fuzzy search...');
        
        // Get similar place names
        const similarPlaces = findSimilarPlaces(query, popularPlaces, 0.4);
        console.log('🎯 Similar places found:', similarPlaces);
        
        // Try searching with similar place names
        for (const similarPlace of similarPlaces.slice(0, 3)) {
          if (similarPlace.toLowerCase() !== query.toLowerCase()) {
            const similarResults = await performSearch(similarPlace);
            results = [...results, ...similarResults];
          }
        }
        
        // Remove duplicates based on coordinates
        const uniqueResults = results.filter((result, index, self) => 
          index === self.findIndex(r => 
            r.coords[0] === result.coords[0] && r.coords[1] === result.coords[1]
          )
        );
        
        results = uniqueResults;
      }
      
      setSearchResults(results);
      setShowSearchResults(true);
      
      // 🚀 AUTO-FLY TO FIRST RESULT
      if (results.length > 0 && mapRef.current) {
        const firstResult = results[0];
        console.log('🛩️ Auto-flying to:', firstResult.name, 'at', firstResult.coords);
        
        setIsMapFlying(true);
        
        // Fly to the location with smooth animation
        mapRef.current.flyTo([firstResult.coords[1], firstResult.coords[0]], 12, {
          duration: 2.0,
          easeLinearity: 0.25
        });
        
        // Also fetch and show place info for the first result
        setTimeout(async () => {
          await fetchPlaceInfo(firstResult);
          setSelectedPlace(firstResult);
          setShowInfoSidebar(true);
          setIsMapFlying(false);
          
          // Show success message
          setAuthMessage(`✅ Arrived at ${firstResult.name}!`);
          setTimeout(() => setAuthMessage(''), 3000);
        }, 2500); // Match the fly duration
      }
      
      // Add to search history
      if (results.length > 0) {
        setSearchHistory(prev => {
          const newHistory = [query, ...prev.filter(item => item !== query)];
          return newHistory.slice(0, 10); // Keep last 10 searches
        });
      }
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    }
    setIsSearching(false);
  };

  const performSearch = async (query) => {
    try {
      const res = await axios.get('http://localhost:5001/api/geocode/search', {
        params: { 
          text: query,
          size: 8 // Limit results
        },
      });
      
      console.log('🔍 Raw search results for:', query, res.data.features);
      
      const results = res.data.features.map(f => {
        const result = {
        id: f.properties.id || Math.random().toString(),
        name: f.properties.name || f.properties.label,
        address: f.properties.street || f.properties.city || f.properties.country || '',
        fullAddress: f.properties.label,
        coords: f.geometry.coordinates,
        type: f.properties.type || 'place',
          bbox: f.bbox || null,
          relevance: calculateSimilarity(query, f.properties.name || f.properties.label)
        };
        console.log('📍 Processed result:', result);
        return result;
      });
      
      // Sort by relevance
      return results.sort((a, b) => b.relevance - a.relevance);
    } catch (error) {
      console.error('Search API error:', error);
      return [];
    }
  };

  const handleSearchInputChange = (value) => {
    setSearchQuery(value);
    
    if (value.trim()) {
      const suggestions = getSearchSuggestions(value);
      setSearchSuggestions(suggestions);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
      setSearchSuggestions([]);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion);
    setShowSuggestions(false);
    searchPlaces(suggestion);
  };

  // Action button handlers
  const handleSavePlace = async () => {
    if (!isAuthenticated) {
      setAuthMessage('Please log in to save places');
      setTimeout(() => setAuthMessage(''), 3000);
      return;
    }

    if (!placeInfo) return;

    try {
      const result = await savePlace({
        name: placeInfo.name,
        fullName: placeInfo.fullName,
        address: placeInfo.address,
        city: placeInfo.city,
        state: placeInfo.state,
        country: placeInfo.country,
        coordinates: placeInfo.coordinates,
        type: placeInfo.type,
        description: placeInfo.description
      });

      if (result.success) {
        setAuthMessage('✅ Place saved successfully!');
        setTimeout(() => setAuthMessage(''), 3000);
      } else {
        setAuthMessage(`❌ ${result.error}`);
        setTimeout(() => setAuthMessage(''), 3000);
      }
    } catch (error) {
      setAuthMessage('❌ Failed to save place');
      setTimeout(() => setAuthMessage(''), 3000);
    }
  };

  const handleSharePlace = () => {
    if (!placeInfo) return;
    
    const shareText = `${placeInfo.fullName}\n📍 ${placeInfo.address}\n🌍 ${placeInfo.city}, ${placeInfo.state}, ${placeInfo.country}`;
    
    if (navigator.share) {
      navigator.share({
        title: placeInfo.fullName,
        text: shareText,
        url: `https://maps.google.com/?q=${placeInfo.coordinates[1]},${placeInfo.coordinates[0]}`
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(shareText).then(() => {
        setAuthMessage('📋 Place details copied to clipboard!');
        setTimeout(() => setAuthMessage(''), 3000);
      });
    }
  };

  const handleOpenInMaps = () => {
    if (!placeInfo) return;
    
    const { coordinates } = placeInfo;
    const url = `https://maps.google.com/?q=${coordinates[1]},${coordinates[0]}`;
    window.open(url, '_blank');
  };

  const handleGetDirections = () => {
    if (!placeInfo) return;
    
    setDestination(placeInfo.fullName);
    setShowInfoSidebar(false);
  };

  const handleSelectSavedPlace = (place) => {
    // Set the place as destination
    setDestination(place.fullName);
    
    // Center map on the saved place
    if (mapRef.current) {
      mapRef.current.flyTo([place.coordinates[1], place.coordinates[0]], 12, {
        duration: 1.5
      });
    }
    
    // Close the saved places modal
    setShowSavedPlaces(false);
  };

  // 🧭 Navigation Functions
  const startNavigation = () => {
    if (!routeCoords.length) {
      setAuthMessage('❌ Please set a route first');
      setTimeout(() => setAuthMessage(''), 3000);
      return;
    }

    if (!userLocation) {
      setAuthMessage('❌ Please enable location access first');
      setTimeout(() => setAuthMessage(''), 3000);
      return;
    }

    console.log('🧭 Starting navigation...');
    setIsNavigating(true);
    
    // Parse route instructions from ORS response
    if (routeData && routeData.features && routeData.features[0]) {
      try {
        const route = routeData.features[0];
        const instructions = parseRouteInstructions(route);
        
        if (instructions.length === 0) {
          setAuthMessage('❌ No navigation instructions available');
          setTimeout(() => setAuthMessage(''), 3000);
          setIsNavigating(false);
          return;
        }
        
        setNavigationData({
          instructions,
          totalDistance: route.properties?.summary?.distance || 0,
          totalDuration: route.properties?.summary?.duration || 0,
          routeCoords: routeCoords
        });
        setCurrentStep(0);
        updateNavigationProgress();
        
        console.log('✅ Navigation started with', instructions.length, 'instructions');
      } catch (error) {
        console.error('❌ Error starting navigation:', error);
        setAuthMessage('❌ Failed to start navigation');
        setTimeout(() => setAuthMessage(''), 3000);
        setIsNavigating(false);
      }
    } else {
      setAuthMessage('❌ No route data available');
      setTimeout(() => setAuthMessage(''), 3000);
      setIsNavigating(false);
    }
  };

  const stopNavigation = () => {
    console.log('🧭 Stopping navigation...');
    setIsNavigating(false);
    setNavigationData(null);
    setCurrentStep(0);
    setDistanceToNextTurn(0);
    setEta(null);
  };

  const parseRouteInstructions = (route) => {
    const instructions = [];
    let stepIndex = 0;
    
    try {
      if (!route.properties || !route.properties.segments) {
        console.log('⚠️ No segments found in route data');
        return [];
      }
      
      route.properties.segments.forEach(segment => {
        if (segment.steps && Array.isArray(segment.steps)) {
          segment.steps.forEach(step => {
            if (step && step.instruction) {
              instructions.push({
                id: stepIndex++,
                instruction: step.instruction,
                distance: step.distance || 0,
                duration: step.duration || 0,
                maneuver: step.maneuver || { type: 'continue' },
                wayPoints: step.way_points || [],
                coordinates: step.geometry && step.geometry.coordinates ? step.geometry.coordinates : []
              });
            }
          });
        }
      });
    } catch (error) {
      console.error('❌ Error parsing route instructions:', error);
      return [];
    }
    
    console.log('📋 Parsed instructions:', instructions.length);
    return instructions;
  };

  const updateNavigationProgress = () => {
    if (!isNavigating || !navigationData || !userLocation) return;

    const currentPos = userLocation;
    const instructions = navigationData.instructions;
    
    if (!instructions || !Array.isArray(instructions)) {
      console.log('⚠️ No instructions available for navigation');
      return;
    }
    
    // Find current step based on position
    let closestStep = 0;
    let minDistance = Infinity;
    
    instructions.forEach((step, index) => {
      if (step.coordinates && Array.isArray(step.coordinates) && step.coordinates.length > 0) {
        const stepCoords = step.coordinates[0]; // Use first coordinate of step
        if (stepCoords && Array.isArray(stepCoords) && stepCoords.length >= 2) {
          const distance = calculateDistance(
            currentPos[0], currentPos[1],
            stepCoords[1], stepCoords[0]
          );
          
          if (distance < minDistance) {
            minDistance = distance;
            closestStep = index;
          }
        }
      }
    });

    setCurrentStep(closestStep);
    
    // Calculate distance to next turn
    if (closestStep < instructions.length - 1) {
      const nextStep = instructions[closestStep + 1];
      if (nextStep && nextStep.coordinates && Array.isArray(nextStep.coordinates) && 
          nextStep.coordinates.length > 0 && Array.isArray(nextStep.coordinates[0]) && 
          nextStep.coordinates[0].length >= 2) {
        const distance = calculateDistance(
          currentPos[0], currentPos[1],
          nextStep.coordinates[0][1], nextStep.coordinates[0][0]
        );
        setDistanceToNextTurn(Math.round(distance));
      } else {
        setDistanceToNextTurn(0);
      }
    } else {
      setDistanceToNextTurn(0);
    }

    // Calculate ETA
    if (navigationData.totalDuration && navigationData.totalDistance) {
      const remainingDistance = navigationData.totalDistance - (closestStep / instructions.length) * navigationData.totalDistance;
      const estimatedTimeMinutes = Math.round((remainingDistance / 1000) * (navigationData.totalDuration / (navigationData.totalDistance / 1000)) / 60);
      setEta(`${estimatedTimeMinutes} min`);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c * 1000; // Convert to meters
  };

  const getTurnIcon = (maneuverType) => {
    switch (maneuverType) {
      case 'turn-left':
        return '⬅️';
      case 'turn-right':
        return '➡️';
      case 'turn-slight-left':
        return '↖️';
      case 'turn-slight-right':
        return '↗️';
      case 'turn-sharp-left':
        return '↙️';
      case 'turn-sharp-right':
        return '↘️';
      case 'uturn-left':
      case 'uturn-right':
        return '🔄';
      case 'roundabout-left':
      case 'roundabout-right':
        return '🔄';
      case 'merge-left':
      case 'merge-right':
        return '🔀';
      case 'ramp-left':
      case 'ramp-right':
        return '🛣️';
      case 'exit-left':
      case 'exit-right':
        return '🚪';
      case 'arrive':
        return '🎯';
      case 'depart':
        return '🚀';
      default:
        return '➡️';
    }
  };

  const handleUserDropdownToggle = () => {
    setShowUserDropdown(!showUserDropdown);
    
    // Auto-hide after 5 seconds
    if (!showUserDropdown) {
      setTimeout(() => {
        setShowUserDropdown(false);
      }, 5000);
    }
  };

  const handleLogout = () => {
    logout();
    setShowUserDropdown(false);
    setAuthMessage('👋 Logged out successfully!');
    setTimeout(() => setAuthMessage(''), 3000);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserDropdown && !event.target.closest('[data-user-dropdown]')) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserDropdown]);

  // 🧭 Real-time GPS tracking for navigation
  useEffect(() => {
    let watchId = null;
    let progressInterval = null;
    
    if (isNavigating && userLocation) {
      console.log('🧭 Starting real-time GPS tracking...');
      
      // Update navigation progress every 3 seconds
      progressInterval = setInterval(() => {
        updateNavigationProgress();
      }, 3000);
      
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
          updateNavigationProgress();
        },
        (error) => {
          console.error('GPS tracking error:', error);
          setAuthMessage('❌ GPS tracking failed');
          setTimeout(() => setAuthMessage(''), 3000);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    }

    return () => {
      if (progressInterval) {
        clearInterval(progressInterval);
      }
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
        console.log('🧭 Stopped GPS tracking');
      }
    };
  }, [isNavigating, userLocation]);

  // Home and Work Location Functions
  const saveHomeLocation = (location) => {
    const homeData = {
      name: location.name,
      address: location.fullName || location.name,
      coords: location.coords
    };
    setHomeLocation(homeData);
    localStorage.setItem('homeLocation', JSON.stringify(homeData));
    alert('🏠 Home location saved successfully!');
  };

  const saveWorkLocation = (location) => {
    const workData = {
      name: location.name,
      address: location.fullName || location.name,
      coords: location.coords
    };
    setWorkLocation(workData);
    localStorage.setItem('workLocation', JSON.stringify(workData));
    alert('🏢 Work location saved successfully!');
  };

  const navigateToHome = () => {
    if (!homeLocation) {
      alert('🏠 No home location set! Please search for your home and set it first.');
      return;
    }
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setOrigin(`${latitude},${longitude}`);
          setDestination(homeLocation.address);
          setShowInfoSidebar(false);
          // Auto-get route after setting origin and destination
          setTimeout(() => {
            getRoute();
          }, 500);
        },
        (err) => {
          console.error('Geolocation error:', err);
          alert('Could not get your location! Please check your browser permissions.');
        },
        { enableHighAccuracy: true }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  const navigateToWork = () => {
    if (!workLocation) {
      alert('🏢 No work location set! Please search for your work and set it first.');
      return;
    }
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setOrigin(`${latitude},${longitude}`);
          setDestination(workLocation.address);
          setShowInfoSidebar(false);
          // Auto-get route after setting origin and destination
          setTimeout(() => {
            getRoute();
          }, 500);
        },
        (err) => {
          console.error('Geolocation error:', err);
          alert('Could not get your location! Please check your browser permissions.');
        },
        { enableHighAccuracy: true }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  // Recent Searches Functions
  const addToRecentSearches = (searchItem) => {
    const newRecentSearches = [searchItem, ...recentSearches.filter(item => item.name !== searchItem.name)].slice(0, 4);
    setRecentSearches(newRecentSearches);
    localStorage.setItem('recentSearches', JSON.stringify(newRecentSearches));
  };

  const handleSearchResultClick = async (result) => {
    console.log('🔍 Search result clicked:', result);
    setSelectedPlace(result);
    setSearchQuery('');
    setShowSearchResults(false);
    setSearchResults([]);
    
    // Add to recent searches
    addToRecentSearches({
      name: result.name,
      fullAddress: result.fullAddress,
      coords: result.coords
    });
    
    // If user location is available, automatically set it as origin
    if (userLocation) {
      setOrigin(`${userLocation[0]},${userLocation[1]}`);
    }
    
    // Center map on the selected location with animation
    if (mapRef.current) {
      mapRef.current.flyTo([result.coords[1], result.coords[0]], 12, {
        duration: 1.5
      });
    }

    // Fetch detailed place information and show sidebar
    await fetchPlaceInfo(result);
    setShowInfoSidebar(true);
    // Close saved places sidebar if open
    setShowSavedPlaces(false);
  };

  const fetchPlaceInfo = async (place) => {
    try {
      console.log('🔍 Fetching place info for:', place);
      
      // First, try to get detailed info from the search result itself
      let detailedInfo = {
        name: place.name,
        fullName: place.fullAddress || place.name,
        address: place.address || '',
        city: '',
        state: '',
        country: '',
        type: place.type || 'place',
        coordinates: place.coords,
        bbox: place.bbox,
        description: getPlaceDescription(place.name, {})
      };

      // Try to extract city, state, country from the full address
      if (place.fullAddress) {
        const addressParts = place.fullAddress.split(', ');
        if (addressParts.length >= 2) {
          // Last part is usually country
          detailedInfo.country = addressParts[addressParts.length - 1];
          
          // Second to last is usually state/province
          if (addressParts.length >= 3) {
            detailedInfo.state = addressParts[addressParts.length - 2];
            detailedInfo.city = addressParts[addressParts.length - 3];
          } else {
            detailedInfo.city = addressParts[addressParts.length - 2];
          }
        }
      }

      // Try reverse geocoding for additional details
      try {
        const res = await axios.get('http://localhost:5001/api/geocode/reverse', {
        params: {
          point: `${place.coords[1]},${place.coords[0]}`,
          size: 1
        },
      });

      if (res.data.features && res.data.features.length > 0) {
        const feature = res.data.features[0];
          console.log('📍 Reverse geocode result:', feature);
          
          // Merge with reverse geocoding data
          detailedInfo = {
            ...detailedInfo,
            fullName: feature.properties.name || detailedInfo.fullName,
            address: feature.properties.street || feature.properties.city || detailedInfo.address,
            city: feature.properties.city || detailedInfo.city,
            state: feature.properties.state || detailedInfo.state,
            country: feature.properties.country || detailedInfo.country,
            type: feature.properties.type || detailedInfo.type,
            bbox: feature.bbox || detailedInfo.bbox
          };
        }
      } catch (reverseError) {
        console.log('⚠️ Reverse geocoding failed, using search result data:', reverseError.message);
      }

      // Ensure we have meaningful data
      if (!detailedInfo.city && detailedInfo.country) {
        // If we only have country, try to extract city from name
        const nameParts = detailedInfo.name.split(', ');
        if (nameParts.length > 1) {
          detailedInfo.city = nameParts[0];
        }
      }

      console.log('✅ Final place info:', detailedInfo);
      console.log('🔍 Setting placeInfo and showInfoSidebar to true');
      setPlaceInfo(detailedInfo);
      setShowInfoSidebar(true);
        
        // Fetch real weather and time data
        await fetchWeatherAndTime(place.coords[1], place.coords[0]);
        
        // Create boundary polygon if bbox is available
      if (detailedInfo.bbox) {
        createBoundaryPolygon(detailedInfo.bbox);
        } else {
          // Create a default boundary around the point
          createDefaultBoundary(place.coords[1], place.coords[0]);
      }
    } catch (error) {
      console.error('❌ Error fetching place info:', error);
      // Set basic info if detailed fetch fails
      const basicInfo = {
        name: place.name,
        fullName: place.fullAddress || place.name,
        address: place.address || 'Address not available',
        city: 'Unknown',
        state: 'Unknown',
        country: 'Unknown',
        type: place.type || 'place',
        coordinates: place.coords,
        description: getPlaceDescription(place.name, {})
      };
      
      console.log('🔄 Using basic info:', basicInfo);
      setPlaceInfo(basicInfo);
      setShowInfoSidebar(true);
      
      // Fetch weather and create default boundary
      await fetchWeatherAndTime(place.coords[1], place.coords[0]);
      createDefaultBoundary(place.coords[1], place.coords[0]);
    }
  };

  const fetchWeatherAndTime = async (lat, lng) => {
    try {
      // Fetch weather data using OpenWeatherMap API
      const weatherRes = await axios.get(`https://api.openweathermap.org/data/2.5/weather`, {
        params: {
          lat,
          lon: lng,
          appid: process.env.REACT_APP_OPENWEATHER_API_KEY,
          units: 'metric'
        }
      });

      // Get IANA timezone name from GeoNames API
      const tzRes = await axios.get('http://api.geonames.org/timezoneJSON', {
        params: {
          lat,
          lng,
          username: 'amoghkulka26177762' // replace with your actual GeoNames username
        }
      });

      const timezoneOffset = weatherRes.data.timezone; // seconds from UTC
      const utcTime = new Date(new Date().toUTCString());
      const localTime = new Date(utcTime.getTime() + timezoneOffset * 1000);

      setPlaceInfo(prev => ({
        ...prev,
        weather: {
          condition: weatherRes.data.weather[0].main,
          temperature: Math.round(weatherRes.data.main.temp),
          icon: weatherRes.data.weather[0].icon
        },
        localTime: localTime
      }));
    } catch (error) {
      console.error('Error fetching weather/time:', error);
      setPlaceInfo(prev => ({
        ...prev,
        weather: {
          condition: 'Unknown',
          temperature: 'N/A',
          icon: '01d'
        },
        localTime: new Date()
      }));
    }
  };

  const getPlaceDescription = (name, properties) => {
    // Generate descriptions based on place type and name
    const descriptions = {
      'bangalore': 'Bengaluru (also called Bangalore) is the capital of India\'s southern Karnataka state. Known as the "Silicon Valley of India", it\'s the center of India\'s high-tech industry and is famous for its pleasant climate, beautiful gardens, and vibrant startup ecosystem.',
      'bengaluru': 'Bengaluru (also called Bangalore) is the capital of India\'s southern Karnataka state. Known as the "Silicon Valley of India", it\'s the center of India\'s high-tech industry and is famous for its pleasant climate, beautiful gardens, and vibrant startup ecosystem.',
      'mumbai': 'Mumbai is the financial capital of India and the capital of Maharashtra state. Known as the "City of Dreams", it\'s home to Bollywood, the Gateway of India, and India\'s largest stock exchange.',
      'delhi': 'Delhi is the capital of India and a major cultural, political, and commercial center. It\'s known for its rich history spanning over 2,000 years, magnificent monuments like Red Fort and India Gate, and diverse culture.',
      'chennai': 'Chennai is the capital of Tamil Nadu and a major cultural, economic, and educational center in South India. Known as the "Detroit of India" for its automobile industry, it\'s also famous for its beaches, temples, and classical music.',
      'hyderabad': 'Hyderabad is the capital of Telangana and known as "Cyberabad" for its IT industry. It\'s famous for its rich history, magnificent architecture including the iconic Charminar, and world-renowned biryani.',
      'kolkata': 'Kolkata is the capital of West Bengal and known as the "Cultural Capital of India". It\'s famous for its literature, art, colonial architecture, and is the birthplace of modern Indian literary and artistic thought.',
      'pune': 'Pune is a major city in Maharashtra known as the "Oxford of the East" for its educational institutions. It\'s also a major IT hub with pleasant weather and rich Maratha heritage.',
      'ahmedabad': 'Ahmedabad is the largest city in Gujarat and a major economic hub. Known for its textile industry, rich cultural heritage, and as the birthplace of Mahatma Gandhi\'s freedom movement.',
      'jaipur': 'Jaipur is the capital of Rajasthan and known as the "Pink City" for its distinctive pink-colored buildings. It\'s famous for its magnificent palaces, forts, and rich Rajput heritage.',
      'lucknow': 'Lucknow is the capital of Uttar Pradesh and known as the "City of Nawabs". It\'s famous for its rich cultural heritage, exquisite cuisine, classical music, and beautiful architecture.',
      'kochi': 'Kochi is a major port city in Kerala known as the "Queen of the Arabian Sea". It\'s famous for its historic Chinese fishing nets, spice trade heritage, and backwaters.',
      'goa': 'Goa is India\'s smallest state known for its pristine beaches, Portuguese colonial architecture, vibrant nightlife, and laid-back coastal lifestyle.',
      'agra': 'Agra is a historic city in Uttar Pradesh, home to the magnificent Taj Mahal, one of the Seven Wonders of the World. It\'s also known for Agra Fort and rich Mughal heritage.',
      'varanasi': 'Varanasi is one of the world\'s oldest continuously inhabited cities and the spiritual capital of India. Located on the banks of the Ganges, it\'s famous for its ghats and ancient temples.',
      'newyork': 'New York City is the most populous city in the United States and a global hub for finance, arts, fashion, and culture. Known as "The Big Apple", it\'s home to iconic landmarks like Times Square and the Statue of Liberty.',
      'london': 'London is the capital of England and the United Kingdom, known for its rich history, royal heritage, iconic landmarks like Big Ben and Tower Bridge, and as a global financial center.',
      'paris': 'Paris is the capital of France, known as the "City of Light" and "City of Love". It\'s famous for the Eiffel Tower, Louvre Museum, fashion, cuisine, and romantic atmosphere.',
      'tokyo': 'Tokyo is the capital of Japan and one of the world\'s most populous metropolitan areas. It\'s known for its blend of traditional and modern culture, technology, cuisine, and cherry blossoms.',
      'dubai': 'Dubai is a major city in the UAE known for its futuristic skyline, luxury shopping, ultramodern architecture like Burj Khalifa, and as a global business hub.',
      'singapore': 'Singapore is a sovereign city-state and island country known for its multicultural society, efficient governance, Marina Bay Sands, and as a major financial center in Asia.'
    };

    const key = name.toLowerCase().replace(/\s+/g, '').replace(/,.*/, '');
    return descriptions[key] || `${name} is a significant location with rich cultural and historical importance.`;
  };

  const createBoundaryPolygon = (bbox) => {
    if (!bbox || bbox.length !== 4) return;
    
    console.log('Creating boundary polygon with bbox:', bbox);
    
    // Create a rectangle polygon from bbox [minLng, minLat, maxLng, maxLat]
    // Ensure proper polygon format with closed loop
    const polygon = [
      [bbox[1], bbox[0]], // bottom-left
      [bbox[1], bbox[3]], // top-left
      [bbox[3], bbox[3]], // top-right
      [bbox[3], bbox[0]], // bottom-right
      [bbox[1], bbox[0]]  // close polygon (same as first point)
    ];
    
    console.log('Created polygon:', polygon);
    
    // Ensure the polygon is properly closed and has enough points
    if (polygon.length >= 3) {
      // Validate that coordinates are valid numbers
      const isValid = polygon.every(coord => 
        Array.isArray(coord) && 
        coord.length === 2 && 
        !isNaN(coord[0]) && 
        !isNaN(coord[1]) &&
        coord[0] >= -90 && coord[0] <= 90 && // latitude bounds
        coord[1] >= -180 && coord[1] <= 180  // longitude bounds
      );
      
      if (isValid) {
    setPlaceBoundary(polygon);
        console.log('✅ Boundary polygon set successfully');
      } else {
        console.warn('⚠️ Invalid polygon coordinates, using default boundary');
        const centerLat = (bbox[1] + bbox[3]) / 2;
        const centerLng = (bbox[0] + bbox[2]) / 2;
        createDefaultBoundary(centerLat, centerLng);
      }
    } else {
      console.warn('⚠️ Polygon has insufficient points, using default boundary');
      // Fallback to circular boundary if polygon is invalid
      const centerLat = (bbox[1] + bbox[3]) / 2;
      const centerLng = (bbox[0] + bbox[2]) / 2;
      createDefaultBoundary(centerLat, centerLng);
    }
  };

  const createDefaultBoundary = (lat, lng) => {
    // Create a circular boundary around the point
    const radius = 0.02; // approximately 2km for better visibility
    const points = [];
    const numPoints = 32;
    
    for (let i = 0; i <= numPoints; i++) {
      const angle = (i / numPoints) * 2 * Math.PI;
      const pointLat = lat + radius * Math.cos(angle);
      const pointLng = lng + radius * Math.sin(angle);
      points.push([pointLat, pointLng]);
    }
    
    console.log('Created default circular boundary:', points);
    setPlaceBoundary(points);
  };

  const getWeatherIcon = (condition) => {
    const weatherIcons = {
      'Clear': '☀️',
      'Clouds': '☁️',
      'Rain': '🌧️',
      'Snow': '❄️',
      'Thunderstorm': '⛈️',
      'Drizzle': '🌦️',
      'Mist': '🌫️',
      'Fog': '🌫️',
      'Smoke': '🌫️',
      'Haze': '🌫️',
      'Dust': '🌫️',
      'Sand': '🌫️',
      'Ash': '🌫️',
      'Squall': '💨',
      'Tornado': '🌪️'
    };
    return weatherIcons[condition] || '🌤️';
  };

  // Map controls handlers
  const handleZoomIn = () => {
    if (mapRef.current && typeof mapRef.current.getZoom === 'function') {
      mapRef.current.setZoom(mapRef.current.getZoom() + 1);
    } else {
      console.warn('Map instance not ready for zoom in');
    }
  };
  const handleZoomOut = () => {
    if (mapRef.current && typeof mapRef.current.getZoom === 'function') {
      mapRef.current.setZoom(mapRef.current.getZoom() - 1);
    } else {
      console.warn('Map instance not ready for zoom out');
    }
  };
  const handleRecenter = () => {
    if (mapRef.current) mapRef.current.setView([19.076, 72.8777], 6);
  };

  const handleUserLocation = () => {
    if (!isAuthenticated) {
      setAuthMessage('GPS location feature requires authentication. Please login to use this feature.');
      return;
    }
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setUserLocation([latitude, longitude]);
          if (mapRef.current) mapRef.current.setView([latitude, longitude], 14);
          setOrigin(`${latitude},${longitude}`);
          
          // If destination is already set, automatically get the route
          if (destination) {
            setTimeout(() => {
              getRoute();
            }, 500); // Small delay to ensure origin is set
          }
        },
        (err) => {
          console.error('Geolocation error:', err);
          alert('Could not get your location! Please check your browser permissions.');
        },
        { enableHighAccuracy: true }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  // Custom marker icons
  const originIcon = L.divIcon({ className: '', html: '🚩', iconSize: [32, 32], iconAnchor: [16, 32] });
  const destIcon = L.divIcon({ className: '', html: '🏁', iconSize: [32, 32], iconAnchor: [16, 32] });
  const waypointIcon = L.divIcon({ className: '', html: '📍', iconSize: [28, 28], iconAnchor: [14, 28] });

  // Helper to check if a string is a valid lat,lng
  function isLatLng(value) {
    // Case 1: String input, e.g., "12.34,56.78"
    if (typeof value === 'string') {
      const parts = value.split(',').map(Number);
      return parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]);
    }
  
    // Case 2: Array input, e.g., [12.34, 56.78]
    if (Array.isArray(value) && value.length === 2) {
      return !isNaN(value[0]) && !isNaN(value[1]);
    }
  
    return false; // Invalid input
  }
  

  // Helper to format coordinates for display
  function formatCoordinates(coordStr) {
    if (!isLatLng(coordStr)) return coordStr;
    const [lat, lng] = coordStr.split(',').map(Number);
    return `📍 Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }

  // Get route highway information
  const getRouteHighway = () => {
    // This would ideally come from the route API response
    // For now, we'll use a default value
    return "NH 44/NH 48";
  };

  return (
    <div>
    <div style={{
      fontFamily: 'Roboto, sans-serif',
      background: darkMode
        ? 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)'
        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh',
      position: 'relative'
    }}>
      

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap');
        
        .glow-route {
          stroke: #6c5ce7;
          stroke-width: 6;
          filter: drop-shadow(0 0 6px #a29bfe);
          animation: pulse-glow 1.2s infinite alternate;
        }
        @keyframes pulse-glow {
          0% { filter: drop-shadow(0 0 6px #a29bfe); }
          100% { filter: drop-shadow(0 0 18px #a29bfe); }
        }
        .leaflet-control-zoom {
          background: #6c5ce7;
          border-radius: 10px;
        }
        .leaflet-control-zoom a {
          color: white !important;
        }
        .custom-marker:hover {
          transform: scale(1.2);
          transition: transform 0.3s;
        }
        .glass-effect {
          background: rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
        .glass-effect-dark {
          background: rgba(0, 0, 0, 0.2);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
      `}</style>

      {/* User Authentication and Dark Mode Buttons - Top Right */}
      <div style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        zIndex: 3000,
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem'
      }}>
        {/* Dark Mode Toggle */}
        <motion.button
          onClick={() => setDarkMode(!darkMode)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            background: darkMode ? 'linear-gradient(135deg, #667eea, #764ba2)' : 'linear-gradient(135deg, #ffd93d, #ff6b6b)',
            color: 'white',
            border: 'none',
            padding: '0.75rem',
            borderRadius: '50%',
            fontSize: '1rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: darkMode ? '0 4px 15px rgba(102, 126, 234, 0.4)' : '0 4px 15px rgba(255, 217, 61, 0.4)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.2)',
            width: '45px',
            height: '45px'
          }}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? '🌙' : '☀️'}
        </motion.button>

        {/* User Authentication */}
        {!isAuthenticated ? (
          <motion.button
            onClick={() => setShowAuthPage(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '12px',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.2)'
            }}
          >
            <FaUser style={{ fontSize: '0.8rem' }} />
            Login
          </motion.button>
        ) : (
          <div style={{ position: 'relative' }} data-user-dropdown>
            <motion.button
              onClick={handleUserDropdownToggle}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                background: 'linear-gradient(135deg, #4285f4, #34a853)',
                color: 'white',
                border: 'none',
                width: '45px',
                height: '45px',
                borderRadius: '50%',
                fontSize: '1.1rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 15px rgba(66, 133, 244, 0.4)',
                backdropFilter: 'blur(10px)',
                border: '2px solid rgba(255,255,255,0.3)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
              title={user?.email || 'User'}
            >
              {user?.email ? 
                user.email.split('@')[0].substring(0, 2).toUpperCase() : 
                'U'
              }
            </motion.button>

            {/* User Dropdown Menu */}
            {showUserDropdown && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: '0',
                  background: darkMode ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.95)',
                  backdropFilter: 'blur(20px)',
                  border: `1px solid ${darkMode ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)'}`,
                  borderRadius: '12px',
                  padding: '0.5rem',
                  marginTop: '0.5rem',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                  zIndex: 3000,
                  minWidth: '150px'
                }}
              >
                <div style={{
                  padding: '0.75rem',
                  borderBottom: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                  fontSize: '0.85rem',
                  color: darkMode ? '#fff' : '#333',
                  fontWeight: 600
                }}>
                  {user?.email}
                </div>
                <motion.button
                  onClick={() => {
                    setShowSavedPlaces(true);
                    setShowUserDropdown(false);
                    // Close info sidebar if open
                    setShowInfoSidebar(false);
                  }}
                  whileHover={{ backgroundColor: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'none',
                    border: 'none',
                    color: darkMode ? '#fff' : '#333',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    borderRadius: '8px'
                  }}
                >
                  <span style={{ fontSize: '1rem' }}>🔖</span>
                  Saved Places
                </motion.button>
                <motion.button
                  onClick={handleLogout}
                  whileHover={{ backgroundColor: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: 'none',
                    border: 'none',
                    color: darkMode ? '#fff' : '#333',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    borderRadius: '8px'
                  }}
                >
                  <FaSignOutAlt style={{ fontSize: '0.8rem' }} />
                  Logout
                </motion.button>
              </motion.div>
            )}
          </div>
        )}
      </div>

      {/* Map Style Button */}
      <div style={{
        position: 'fixed',
        bottom: '2rem',
        right: '8rem',
        zIndex: 2500,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <div style={{
          background: 'rgba(255,255,255,0.95)',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          padding: '0.75rem',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(0,0,0,0.1)'
        }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            alignItems: 'center'
          }}>
            <label style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#333',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              margin: 0
            }}>
              Map Style
            </label>
            <select
              value={mapTheme}
              onChange={e => setMapTheme(e.target.value)}
              style={{
                padding: '0.5rem',
                borderRadius: '8px',
                border: '1px solid #e1e5e9',
                fontSize: '0.85rem',
                background: '#fff',
                color: '#333',
                cursor: 'pointer',
                minWidth: '100px',
                textAlign: 'center'
              }}
            >
              <option value="streets">🗺️ Streets</option>
              <option value="dark">🌙 Dark</option>
              <option value="satellite">🛰️ Satellite</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reset Button */}
      <button
        onClick={resetMap}
        title="Reset Map"
        style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          background: 'linear-gradient(135deg, #ff6b6b, #ee5a52)',
          color: 'white',
          border: 'none',
          padding: '1rem',
          borderRadius: '50%',
          fontSize: '1.5rem',
          cursor: 'pointer',
          boxShadow: '0 8px 25px rgba(255, 107, 107, 0.4)',
          zIndex: 2500,
          transition: 'all 0.3s ease',
          width: '60px',
          height: '60px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1) rotate(180deg)';
          e.currentTarget.style.boxShadow = '0 12px 35px rgba(255, 107, 107, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1) rotate(0deg)';
          e.currentTarget.style.boxShadow = '0 8px 25px rgba(255, 107, 107, 0.4)';
        }}
      >
        <FaSyncAlt />
      </button>

      {/* Full Screen Map Container */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 0
      }}>
        {/* Map */}
        <div style={{
          height: '100vh',
          width: '100vw',
          position: 'relative'
        }}>
          <div className={darkMode ? 'glass-effect-dark' : 'glass-effect'} style={{
            height: '100%',
            borderRadius: '0',
            overflow: 'hidden',
            boxShadow: 'none',
            position: 'relative'
          }}>
            


            {/* Map */}
            <MapContainer
              center={[19.076, 72.8777]}
              zoom={6}
              zoomControl={false}
              style={{ height: '100%', width: '100%', zIndex: 1, position: 'relative' }}
              whenCreated={(mapInstance) => { mapRef.current = mapInstance }}
            >
              <TileLayer
                url={tileLayerUrls[mapTheme]}
              />
              <CustomMapEvents setWaypoints={setWaypoints} />
              {userLocation && (
                <Marker position={userLocation} icon={L.divIcon({ className: '', html: '🧑‍🚀', iconSize: [32, 32], iconAnchor: [16, 32] })}>
                  <Popup>Your Location</Popup>
                </Marker>
              )}
              {origin && isLatLng(origin) && (
                <Marker position={origin.split(',').map(Number)} icon={originIcon}>
                  <Popup>Origin</Popup>
                </Marker>
              )}
              {destination && isLatLng(destination) && (
                <Marker position={destination.split(',').map(Number)} icon={destIcon}>
                  <Popup>Destination</Popup>
                </Marker>
              )}
              {waypoints.map((pos, i) => (
                <motion.div
                  key={i}
                  initial={{ y: -40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.1, type: 'spring', stiffness: 120 }}
                  style={{ position: 'absolute', zIndex: 1000 }}
                >
                  <Marker position={pos} icon={waypointIcon} className="custom-marker">
                    <Popup>🔗 Waypoint {i + 1}</Popup>
                  </Marker>
                </motion.div>
              ))}
              {stops.map((stop, i) => (
                <Marker 
                  key={`stop-${i}`} 
                  position={[stop.coordinates[1], stop.coordinates[0]]} 
                  icon={L.divIcon({ className: '', html: '🛑', iconSize: [28, 28], iconAnchor: [14, 28] })}
                >
                  <Popup>
                    <strong>Stop {i + 1}</strong><br/>
                    {stop.displayName}
                  </Popup>
                </Marker>
              ))}
              {routeCoords.length > 0 && (
                <>
                  <AnimatedPolyline positions={routeCoords} />
                  
                  {/* Route Info Box positioned on the route */}
                  {routeCoords && routeCoords.length > 0 && (
                    <Marker
                      position={routeCoords[Math.floor(routeCoords.length / 2)]}
                      icon={L.divIcon({
                        className: 'route-info-marker',
                        html: `
                          <div style="
                            background: rgba(255,255,255,0.95);
                            backdrop-filter: blur(10px);
                            border: 1px solid rgba(0,0,0,0.1);
                            border-radius: 8px;
                            padding: 0.5rem 0.75rem;
                            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
                            display: flex;
                            align-items: center;
                            gap: 0.5rem;
                            font-size: 0.85rem;
                            font-weight: 600;
                            color: #333;
                            min-width: 120px;
                            justify-content: center;
                            white-space: nowrap;
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                          ">
                            <span style="font-size: 1rem;">🚗</span>
                            <div style="text-align: center;">
                              <div style="font-size: 0.9rem; font-weight: 700; color: #ff6b35;">${duration}</div>
                              <div style="font-size: 0.8rem; color: #666;">${distance}</div>
                            </div>
                          </div>
                        `,
                        iconSize: [150, 50],
                        iconAnchor: [75, 25]
                      })}
                      eventHandlers={{
                        click: () => {}, // Prevent click events
                        mouseover: () => {}, // Prevent hover events
                        mouseout: () => {} // Prevent hover events
                      }}
                    />
                  )}
                </>
              )}
              {placeBoundary && (
                <Polygon 
                  positions={placeBoundary} 
                  pathOptions={{ 
                    color: '#ff6b6b', 
                    weight: 3, 
                    dashArray: '10, 10',
                    fillColor: '#ff6b6b',
                    fillOpacity: 0.1
                  }} 
                />
              )}
            </MapContainer>
            
            {/* Map Flying Indicator */}
            {isMapFlying && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  background: 'rgba(0,0,0,0.8)',
                  color: 'white',
                  padding: '1rem 2rem',
                  borderRadius: '15px',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  zIndex: 2000,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  fontSize: '1.1rem',
                  fontWeight: 500
                }}
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  style={{ fontSize: '1.5rem' }}
                >
                  🛩️
                </motion.div>
                <span>Flying to location...</span>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Overlay Sidebar */}
      <div style={{
        position: 'fixed',
        top: '1rem',
        left: '1rem',
        width: '400px',
        maxHeight: 'calc(100vh - 2rem)',
        zIndex: 2000,
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingRight: '0.5rem',
        background: 'rgba(0,0,0,0.1)',
        borderRadius: '15px',
        padding: '0.5rem'
      }}>
          
          {/* Header Card - Hidden when info card is shown */}
          {!showInfoSidebar && (
          <div className={darkMode ? 'glass-effect-dark' : 'glass-effect'} style={{
            padding: '2rem',
            borderRadius: '20px',
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
              marginBottom: '1rem'
            }}>
              <div style={{
                fontSize: '2.5rem',
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))'
              }}>
                🧭
              </div>
              <h1 style={{
                fontSize: '1.8rem',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #667eea, #764ba2)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                margin: 0
              }}>
                PATHFINDER
              </h1>
            </div>
                        <p style={{
              color: darkMode ? '#ccc' : '#666',
              fontSize: '0.9rem',
              margin: 0,
              opacity: 0.8
            }}>
              Smart Navigation & Route Planning
            </p>
          </div>
          )}

          {/* Search Card */}
          <div className={darkMode ? 'glass-effect-dark' : 'glass-effect'} style={{
            padding: '1.5rem',
            borderRadius: '20px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            position: 'relative',
            zIndex: 200,
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            <h3 style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              color: darkMode ? '#fff' : '#333',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              🔍 Search Places
            </h3>
            
            <div style={{
              position: 'relative',
              marginBottom: '1rem'
            }}>
              <input
                type="text"
                placeholder="Search for places..."
                value={searchQuery}
                onChange={(e) => {
                  handleSearchInputChange(e.target.value);
                  if (e.target.value.trim()) {
                    searchPlaces(e.target.value);
                  } else {
                    setShowSearchResults(false);
                    setSearchResults([]);
                  }
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    console.log('🚀 Enter pressed, searching for:', searchQuery);
                    searchPlaces(searchQuery);
                    setShowSuggestions(false);
                    setShowSearchResults(true);
                  }
                }}
                onFocus={() => {
                  if (searchQuery.trim()) {
                    setShowSearchResults(true);
                  }
                  // Show suggestions when focused
                  if (searchQuery.trim()) {
                    const suggestions = getSearchSuggestions(searchQuery);
                    setSearchSuggestions(suggestions);
                    setShowSuggestions(true);
                  }
                  // Hide other suggestions when search is focused
                  setShowOriginSuggestions(false);
                  setShowDestSuggestions(false);
                  setShowStopSuggestions(false);
                }}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
                style={{
                  width: '100%',
                  padding: '1rem 1.25rem',
                  borderRadius: '12px',
                  border: '2px solid rgba(255,255,255,0.2)',
                  fontSize: '1rem',
                  background: 'rgba(255,255,255,0.9)',
                  color: '#333',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease',
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'Roboto, sans-serif'
                }}
              />
              {isSearching && (
                <div style={{
                  position: 'absolute',
                  right: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#6c5ce7',
                  fontSize: '1.2rem'
                }}>
                  ⏳
                </div>
              )}
            </div>

            {/* Search Suggestions */}
            {showSuggestions && searchSuggestions.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                background: darkMode ? '#2a2a2a' : '#fff',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                zIndex: 10001,
                maxHeight: '200px',
                overflowY: 'auto',
                marginTop: '0.5rem',
                border: '1px solid rgba(255,255,255,0.1)'
              }}>
                <div style={{
                  padding: '0.75rem 1rem',
                  fontSize: '0.85rem',
                  color: darkMode ? '#ccc' : '#666',
                  borderBottom: '1px solid rgba(255,255,255,0.1)',
                  fontWeight: 500
                }}>
                  💡 Suggestions & Popular Places
                </div>
                {searchSuggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    onClick={() => handleSuggestionClick(suggestion)}
                    style={{
                      padding: '0.75rem 1rem',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    <div style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #74b9ff, #0984e3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '0.9rem'
                    }}>
                      🔍
                    </div>
                    <div style={{
                      fontSize: '0.9rem',
                      color: darkMode ? '#fff' : '#333',
                      fontWeight: 500
                    }}>
                      {suggestion}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Search Results */}
            {showSearchResults && searchResults.length > 0 && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                background: darkMode ? '#2a2a2a' : '#fff',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                zIndex: 10000,
                maxHeight: '250px',
                overflowY: 'auto',
                marginTop: '0.5rem',
                border: '1px solid rgba(255,255,255,0.1)'
              }}>
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    onClick={() => handleSearchResultClick(result)}
                    style={{
                      padding: '1rem',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    <div style={{
                      width: '35px',
                      height: '35px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '1rem'
                    }}>
                      📍
                    </div>
                    <div style={{ flex: '1' }}>
                      <div style={{
                        fontWeight: 600,
                        fontSize: '0.95rem',
                        color: darkMode ? '#fff' : '#333',
                        marginBottom: '0.25rem'
                      }}>
                        {result.name}
                      </div>
                      <div style={{
                        fontSize: '0.85rem',
                        color: darkMode ? '#ccc' : '#666',
                        lineHeight: '1.3'
                      }}>
                        {result.address}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Home and Work Quick Access */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              marginTop: '1rem',
              marginBottom: '1rem'
            }}>
              <motion.button
                onClick={navigateToHome}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  padding: '0.75rem',
                  background: homeLocation 
                    ? 'linear-gradient(135deg, #fd79a8, #e84393)' 
                    : 'linear-gradient(135deg, #ddd, #bbb)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: homeLocation ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem',
                  opacity: homeLocation ? 1 : 0.6
                }}
              >
                <div style={{ fontSize: '1.2rem' }}>🏠</div>
                <div>{homeLocation ? 'Go Home' : 'Set Home'}</div>
                {homeLocation && (
                  <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>
                    {homeLocation.name}
          </div>
                )}
              </motion.button>
              
              <motion.button
                onClick={navigateToWork}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  padding: '0.75rem',
                  background: workLocation 
                    ? 'linear-gradient(135deg, #6c5ce7, #5f3dc4)' 
                    : 'linear-gradient(135deg, #ddd, #bbb)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: workLocation ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem',
                  opacity: workLocation ? 1 : 0.6
                }}
              >
                <div style={{ fontSize: '1.2rem' }}>🏢</div>
                <div>{workLocation ? 'Go to Work' : 'Set Work'}</div>
                {workLocation && (
                  <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>
                    {workLocation.name}
                  </div>
                )}
              </motion.button>
            </div>

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div>
                <div style={{
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: darkMode ? '#ccc' : '#666',
                  marginBottom: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  🕒 Recent Searches
                </div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem'
                }}>
                  {recentSearches.slice(0, 4).map((search, index) => (
                    <motion.button
                      key={index}
                      onClick={() => handleSearchResultClick(search)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      style={{
                        padding: '0.5rem',
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        color: darkMode ? '#fff' : '#333',
                        cursor: 'pointer',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <div style={{ fontSize: '0.9rem' }}>📍</div>
                      <div style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {search.name}
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Info Card - Shows below search when place is selected */}
          {showInfoSidebar && placeInfo && (
            <div className={darkMode ? 'glass-effect-dark' : 'glass-effect'} style={{
              padding: '1.5rem',
              borderRadius: '20px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
              position: 'relative',
              zIndex: 200,
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.2)',
              marginBottom: '1rem'
            }}>
              {/* Close Button */}
              <button
                onClick={() => setShowInfoSidebar(false)}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  color: darkMode ? '#fff' : '#333',
                  zIndex: 10001
                }}
              >
                ✕
              </button>

              {/* Content */}
              <div style={{ paddingRight: '2rem' }}>
                {/* Header */}
                <div style={{ marginBottom: '1rem' }}>
                  <h3 style={{
                    fontSize: '1.2rem',
                    fontWeight: '700',
                    marginBottom: '0.5rem',
                    color: darkMode ? '#fff' : '#333'
                  }}>
                    {placeInfo.name}
                  </h3>
                  <p style={{
                    fontSize: '0.85rem',
                    color: darkMode ? '#ccc' : '#666',
                    marginBottom: '0.5rem'
                  }}>
                    {placeInfo.fullName}
                  </p>
                  {placeInfo.address && (
                    <p style={{
                      fontSize: '0.8rem',
                      color: darkMode ? '#aaa' : '#777',
                      marginBottom: '0.5rem'
                    }}>
                      📍 {placeInfo.address}
                    </p>
                  )}
                  {placeInfo.city && placeInfo.state && (
                    <p style={{
                      fontSize: '0.8rem',
                      color: darkMode ? '#aaa' : '#777'
                    }}>
                      🏙️ {placeInfo.city}, {placeInfo.state}
                    </p>
                  )}
                </div>

                {/* Place Description */}
                {placeInfo.description && (
                  <div style={{
                    background: 'rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    padding: '1rem',
                    marginBottom: '1rem',
                    border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`
                  }}>
                    <div style={{
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      marginBottom: '0.5rem',
                      color: darkMode ? '#a0a0a0' : '#666',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      📖 About This Place
                    </div>
                    <p style={{
                      fontSize: '0.85rem',
                      lineHeight: '1.5',
                      color: darkMode ? '#e0e0e0' : '#444',
                      margin: 0
                    }}>
                      {placeInfo.description}
                    </p>
                  </div>
                )}

                {/* Weather Info */}
                {placeInfo.weather && (
                  <div style={{
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}>
                    <div style={{ fontSize: '1.5rem' }}>
                      {getWeatherIcon(placeInfo.weather.condition)}
                    </div>
                    <div>
                      <div style={{
                        fontSize: '1rem',
                        fontWeight: '600',
                        marginBottom: '0.25rem'
                      }}>
                        {placeInfo.weather.temperature}°C
                      </div>
                      <div style={{
                        fontSize: '0.8rem',
                        color: darkMode ? '#ccc' : '#666'
                      }}>
                        {placeInfo.weather.condition}
                      </div>
                    </div>
                    {placeInfo.localTime && (
                      <div style={{
                        marginLeft: 'auto',
                        textAlign: 'right',
                        fontSize: '0.75rem',
                        color: darkMode ? '#ccc' : '#666'
                      }}>
                        🕐 {placeInfo.localTime.toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  marginBottom: '0.75rem'
                }}>
                  <motion.button
                    onClick={() => {
                      // Auto-fetch current location and get directions
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const { latitude, longitude } = pos.coords;
                            setOrigin(`${latitude},${longitude}`);
                            setDestination(placeInfo.fullName || placeInfo.name);
                            setShowInfoSidebar(false);
                            // Auto-get route after setting origin and destination
                            setTimeout(() => {
                              getRoute();
                            }, 500);
                          },
                          (err) => {
                            console.error('Geolocation error:', err);
                            alert('Could not get your location! Please check your browser permissions.');
                          },
                          { enableHighAccuracy: true }
                        );
                      } else {
                        alert('Geolocation is not supported by your browser.');
                      }
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      padding: '0.5rem',
                      background: 'linear-gradient(135deg, #667eea, #764ba2)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    🧭 Get Directions
                  </motion.button>
                  
                  <motion.button
                    onClick={handleOpenInMaps}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      padding: '0.5rem',
                      background: 'linear-gradient(135deg, #00b894, #00a085)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    🗺️ Open in Maps
                  </motion.button>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  marginBottom: '0.75rem'
                }}>
                  <motion.button
                    onClick={handleSharePlace}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      padding: '0.5rem',
                      background: 'linear-gradient(135deg, #74b9ff, #0984e3)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    📤 Share
                  </motion.button>
                  
                  <motion.button
                    onClick={handleSavePlace}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      padding: '0.5rem',
                      background: 'linear-gradient(135deg, #ffa726, #ff9800)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    💾 Save Place
                  </motion.button>
                </div>

                {/* Home and Work Buttons */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  marginBottom: '0.75rem'
                }}>
                  <motion.button
                    onClick={() => saveHomeLocation(placeInfo)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      padding: '0.5rem',
                      background: 'linear-gradient(135deg, #fd79a8, #e84393)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    🏠 Set as Home
                  </motion.button>
                  
                  <motion.button
                    onClick={() => saveWorkLocation(placeInfo)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      padding: '0.5rem',
                      background: 'linear-gradient(135deg, #6c5ce7, #5f3dc4)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.25rem'
                    }}
                  >
                    🏢 Set as Work
                  </motion.button>
                </div>

                {/* Coordinates */}
                {placeInfo.coordinates && (
                  <div style={{
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: '6px',
                    padding: '0.5rem',
                    fontSize: '0.7rem',
                    color: darkMode ? '#aaa' : '#777',
                    textAlign: 'center'
                  }}>
                    📍 Coordinates: {placeInfo.coordinates[1].toFixed(6)}, {placeInfo.coordinates[0].toFixed(6)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Route Planning Card - Hidden when info card is shown */}
          {!showInfoSidebar && (
          <div className={darkMode ? 'glass-effect-dark' : 'glass-effect'} style={{
            padding: '1.5rem',
            borderRadius: '20px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            flex: 1,
            position: 'relative',
            zIndex: 50
          }}>
            <h3 style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              color: darkMode ? '#fff' : '#333',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              🛣️ Route Planning
            </h3>

            {/* Authentication Message */}
            {authMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  padding: '0.75rem',
                  background: 'linear-gradient(135deg, #ff6b6b, #ee5a52)',
                  borderRadius: '10px',
                  marginBottom: '1rem',
                  color: 'white',
                  fontSize: '0.85rem',
                  textAlign: 'center',
                  fontWeight: 500
                }}
              >
                {authMessage}
              </motion.div>
            )}

            {/* Origin Input */}
            <div style={{ marginBottom: '1rem', position: 'relative' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '0.5rem'
              }}>
                <label style={{
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  color: darkMode ? '#ccc' : '#666',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}>
                  <span style={{ fontSize: '0.8rem' }}>🟢</span>
                  From
                </label>
                
                {/* Swap Button */}
                <motion.button
                  onClick={() => {
                    const tempOrigin = origin;
                    const tempDest = destination;
                    setOrigin(tempDest);
                    setDestination(tempOrigin);
                    setAuthMessage('🔄 Origin and destination swapped!');
                    setTimeout(() => setAuthMessage(''), 2000);
                  }}
                  whileHover={{ scale: 1.1, rotate: 180 }}
                  whileTap={{ scale: 0.9 }}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '28px',
                    height: '28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    color: darkMode ? '#fff' : '#333',
                    transition: 'all 0.3s ease'
                  }}
                  title="Swap origin and destination"
                >
                  ↕️
                </motion.button>
              </div>
              <input
                type="text"
                placeholder="Enter origin..."
                value={isLatLng(origin) ? formatCoordinates(origin) : origin}
                onChange={async (e) => {
                  setOrigin(e.target.value);
                  setShowOriginSuggestions(true);
                  await fetchSuggestions(e.target.value, setOriginSuggestions);
                }}
                onFocus={async (e) => {
                  setShowOriginSuggestions(true);
                  await fetchSuggestions(origin, setOriginSuggestions);
                  // Hide other suggestions when origin is focused
                  setShowSearchResults(false);
                  setShowDestSuggestions(false);
                  setShowStopSuggestions(false);
                }}
                onBlur={() => setTimeout(() => setShowOriginSuggestions(false), 200)}
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  borderRadius: '10px',
                  border: '2px solid rgba(255,255,255,0.2)',
                  fontSize: '0.95rem',
                  background: 'rgba(255,255,255,0.9)',
                  color: '#333',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease',
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'Roboto, sans-serif'
                }}
              />
              
              {/* Connection Line */}
              <div style={{
                position: 'absolute',
                left: '1rem',
                top: '100%',
                width: '2px',
                height: '1rem',
                background: 'linear-gradient(to bottom, #00b894, #00a085)',
                zIndex: 1
              }} />
              
              {/* Origin Suggestions */}
              {showOriginSuggestions && originSuggestions.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: darkMode ? '#2a2a2a' : '#fff',
                  borderRadius: '12px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                  zIndex: 10001,
                  maxHeight: '200px',
                  overflowY: 'auto',
                  marginTop: '0.5rem',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}>
                  {originSuggestions.map((suggestion, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setOrigin(suggestion.label);
                        setShowOriginSuggestions(false);
                      }}
                      style={{
                        padding: '0.75rem 1rem',
                        cursor: 'pointer',
                        borderBottom: '1px solid rgba(255,255,255,0.1)',
                        transition: 'background-color 0.2s',
                        color: darkMode ? '#fff' : '#333'
                      }}
                      onMouseEnter={(e) => e.target.style.backgroundColor = darkMode ? 'rgba(255,255,255,0.1)' : '#f8f9fa'}
                      onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                    >
                      {suggestion.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Destination Input */}
            <div style={{ marginBottom: '1.5rem', position: 'relative' }}>
              <label style={{
                fontSize: '0.9rem',
                fontWeight: 500,
                color: darkMode ? '#ccc' : '#666',
                marginBottom: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}>
                <span style={{ fontSize: '0.8rem' }}>🔴</span>
                To
              </label>
              <input
                type="text"
                placeholder="Enter destination..."
                value={destination}
                onChange={async (e) => {
                  setDestination(e.target.value);
                  setShowDestSuggestions(true);
                  await fetchSuggestions(e.target.value, setDestSuggestions);
                }}
                onFocus={async (e) => {
                  setShowDestSuggestions(true);
                  await fetchSuggestions(destination, setDestSuggestions);
                  // Hide other suggestions when destination is focused
                  setShowSearchResults(false);
                  setShowOriginSuggestions(false);
                  setShowStopSuggestions(false);
                }}
                onBlur={() => setTimeout(() => setShowDestSuggestions(false), 200)}
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  borderRadius: '10px',
                  border: '2px solid rgba(255,255,255,0.2)',
                  fontSize: '0.95rem',
                  background: 'rgba(255,255,255,0.9)',
                  color: '#333',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease',
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'Roboto, sans-serif'
                }}
              />
              
              {/* Destination Suggestions */}
              {showDestSuggestions && destSuggestions.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: darkMode ? '#2a2a2a' : '#fff',
                  borderRadius: '12px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                  zIndex: 10001,
                  maxHeight: '200px',
                  overflowY: 'auto',
                  marginTop: '0.5rem',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}>
                  {destSuggestions.map((suggestion, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setDestination(suggestion.label);
                        setShowDestSuggestions(false);
                      }}
                      style={{
                        padding: '0.75rem 1rem',
                        cursor: 'pointer',
                        borderBottom: '1px solid rgba(255,255,255,0.1)',
                        transition: 'background-color 0.2s',
                        color: darkMode ? '#fff' : '#333'
                      }}
                      onMouseEnter={(e) => e.target.style.backgroundColor = darkMode ? 'rgba(255,255,255,0.1)' : '#f8f9fa'}
                      onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                    >
                      {suggestion.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}>
              <div style={{
                display: 'flex',
                gap: '0.5rem'
              }}>
                <button
                  onClick={getRoute}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #667eea, #764ba2)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: 600,
                    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
                  }}
                >
                  ✨ Get Route
                </button>
                
                <motion.button
                  onClick={() => {
                    setOrigin('');
                    setDestination('');
                    setRouteCoords([]);
                    setRouteData(null);
                    setDistance('');
                    setDuration('');
                    setStops([]);
                    setAuthMessage('🗑️ Route cleared!');
                    setTimeout(() => setAuthMessage(''), 2000);
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  style={{
                    padding: '1rem',
                    background: 'rgba(255,255,255,0.1)',
                    color: darkMode ? '#fff' : '#333',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    minWidth: '50px'
                  }}
                  title="Clear route"
                >
                  🗑️
                </motion.button>
              </div>

              <button
                onClick={handleUserLocation}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: isAuthenticated 
                    ? 'linear-gradient(135deg, #00b894, #00a085)' 
                    : 'linear-gradient(135deg, #95a5a6, #7f8c8d)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: isAuthenticated ? 'pointer' : 'not-allowed',
                  fontSize: '1rem',
                  fontWeight: 600,
                  boxShadow: isAuthenticated 
                    ? '0 4px 15px rgba(0, 184, 148, 0.4)' 
                    : '0 4px 15px rgba(149, 165, 166, 0.4)',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  opacity: isAuthenticated ? 1 : 0.7
                }}
                onMouseEnter={(e) => {
                  if (isAuthenticated) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(0, 184, 148, 0.6)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (isAuthenticated) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 184, 148, 0.4)';
                  }
                }}
              >
                {isAuthenticated ? '📍 Use My Location' : '🔒 Login to Use GPS'}
              </button>
            </div>

            {/* Enhanced Route Info */}
            {distance && duration && (
              <div style={{
                marginTop: '1.5rem',
                padding: '1.5rem',
                background: 'rgba(255,255,255,0.1)',
                borderRadius: '15px',
                border: '1px solid rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)'
              }}>
                {/* Route Summary Header */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                  padding: '0.75rem',
                  background: 'rgba(255,255,255,0.05)',
                  borderRadius: '10px'
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #667eea, #764ba2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem'
                  }}>
                    🚗
                  </div>
                  <div style={{ flex: '1' }}>
                                         <div style={{
                       fontSize: '1rem',
                       fontWeight: '600',
                       color: darkMode ? '#fff' : '#333',
                       marginBottom: '0.25rem'
                     }}>
                       Fastest route via {getRouteHighway()}
                     </div>
                    <div style={{
                      fontSize: '0.85rem',
                      color: darkMode ? '#ccc' : '#666'
                    }}>
                      Fastest route, despite the usual traffic
                    </div>
                  </div>
                  <div style={{
                    textAlign: 'right'
                  }}>
                    <div style={{
                      fontSize: '1.2rem',
                      fontWeight: '700',
                      color: '#ff6b35',
                      marginBottom: '0.25rem'
                    }}>
                      {duration}
                    </div>
                    <div style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#ff6b35'
                    }}>
                      {distance}
                    </div>
                  </div>
                </div>

                {/* Route Details */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{
                    padding: '0.75rem',
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '0.8rem',
                      color: darkMode ? '#ccc' : '#666',
                      marginBottom: '0.25rem'
                    }}>
                      📏 Distance
                    </div>
                    <div style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: darkMode ? '#fff' : '#333'
                    }}>
                      {distance}
                    </div>
                  </div>
                  <div style={{
                    padding: '0.75rem',
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '0.8rem',
                      color: darkMode ? '#ccc' : '#666',
                      marginBottom: '0.25rem'
                    }}>
                      ⏱️ Duration
                    </div>
                    <div style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: darkMode ? '#fff' : '#333'
                    }}>
                      {duration}
                    </div>
                  </div>
                </div>
                
                {/* 🧭 Navigation Button */}
                <motion.button
                  onClick={isNavigating ? stopNavigation : startNavigation}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: isNavigating 
                      ? 'linear-gradient(135deg, #ff6b6b, #ee5a52)' 
                      : 'linear-gradient(135deg, #00b894, #00a085)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                  }}
                >
                  {isNavigating ? (
                    <>
                      <span>🛑</span>
                      Stop Navigation
                    </>
                  ) : (
                    <>
                      <span>🧭</span>
                      Start Navigation
                    </>
                  )}
                </motion.button>
              </div>
            )}

            {/* Stops Counter */}
            {stops.length > 0 && (
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem',
                background: 'linear-gradient(135deg, #ffa726, #ff9800)',
                borderRadius: '10px',
                textAlign: 'center',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.9rem'
              }}>
                🛑 {stops.length} Stop{stops.length > 1 ? 's' : ''} Added
              </div>
            )}
          </div>

          )}

          {/* Stops Management */}
          {stops.length > 0 && (
            <div className={darkMode ? 'glass-effect-dark' : 'glass-effect'} style={{
              padding: '1.5rem',
              borderRadius: '20px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem'
              }}>
                <h3 style={{
                  fontSize: '1rem',
                  fontWeight: 600,
                  color: darkMode ? '#fff' : '#333',
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  🛑 Stops
                </h3>
                <button
                  onClick={() => setShowStopInput(true)}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'linear-gradient(135deg, #74b9ff, #0984e3)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 500
                  }}
                >
                  ➕ Add
                </button>
              </div>
              
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                maxHeight: '200px',
                overflowY: 'auto'
              }}>
                {stops.map((stop, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem'
                    }}>
                      <span style={{
                        background: 'linear-gradient(135deg, #667eea, #764ba2)',
                        color: 'white',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        fontWeight: 'bold'
                      }}>
                        {index + 1}
                      </span>
                      <span style={{
                        color: darkMode ? '#fff' : '#333',
                        fontWeight: 500,
                        fontSize: '0.9rem'
                      }}>
                        {stop.displayName}
                      </span>
                    </div>
                    <button
                      onClick={() => removeStop(index)}
                      style={{
                        background: 'linear-gradient(135deg, #ff6b6b, #ee5a52)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add Stop Button (when no stops) */}
          {stops.length === 0 && (
            <button
              onClick={() => {
                if (!isAuthenticated) {
                  setAuthMessage('Adding stops requires authentication. Please login to use this feature.');
                  return;
                }
                setShowStopInput(true);
              }}
              style={{
                width: '100%',
                padding: '1rem',
                background: isAuthenticated 
                  ? 'linear-gradient(135deg, #74b9ff, #0984e3)' 
                  : 'linear-gradient(135deg, #95a5a6, #7f8c8d)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                cursor: isAuthenticated ? 'pointer' : 'not-allowed',
                fontSize: '1rem',
                fontWeight: 600,
                boxShadow: isAuthenticated 
                  ? '0 4px 15px rgba(116, 185, 255, 0.4)' 
                  : '0 4px 15px rgba(149, 165, 166, 0.4)',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                opacity: isAuthenticated ? 1 : 0.7
              }}
              onMouseEnter={(e) => {
                if (isAuthenticated) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(116, 185, 255, 0.6)';
                }
              }}
              onMouseLeave={(e) => {
                if (isAuthenticated) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(116, 185, 255, 0.4)';
                }
              }}
            >
              {isAuthenticated ? '➕ Add Stop' : '🔒 Login to Add Stops'}
            </button>
          )}
        </div>
      </div>

      {/* Saved Places Sidebar */}
      <SavedPlaces
        darkMode={darkMode}
        isOpen={showSavedPlaces}
        onClose={() => {
          setShowSavedPlaces(false);
        }}
        onSelectPlace={handleSelectSavedPlace}
      />

      {/* Navigation Overlay */}
      <NavigationOverlay
        isNavigating={isNavigating}
        navigationData={navigationData}
        currentStep={currentStep}
        distanceToNextTurn={distanceToNextTurn}
        eta={eta}
        onStopNavigation={stopNavigation}
      />

      {/* Notification */}
      <AnimatePresence>
        {authMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            style={{
              position: 'fixed',
              top: '2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              background: darkMode ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.9)',
              color: darkMode ? '#fff' : '#333',
              padding: '1rem 2rem',
              borderRadius: '12px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
              zIndex: 10001,
              backdropFilter: 'blur(10px)',
              border: `1px solid ${darkMode ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)'}`,
              fontSize: '0.9rem',
              fontWeight: 500
            }}
          >
            {authMessage}
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
};


export default MapComponent;