import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [savedPlaces, setSavedPlaces] = useState([]);

  // Set up axios defaults
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Check if user is authenticated on app load
  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const response = await axios.get('http://localhost:5001/api/auth/profile');
          setUser(response.data.user);
        } catch (error) {
          console.error('Auth check failed:', error);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [token]);

  const login = async (email, password) => {
    try {
      const response = await axios.post('http://localhost:5001/api/auth/login', {
        email,
        password
      });

      const { token: newToken, user: userData } = response.data;
      
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('token', newToken);
      
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      const response = await axios.post('http://localhost:5001/api/auth/register', {
        username,
        email,
        password
      });

      const { token: newToken, user: userData } = response.data;
      
      setToken(newToken);
      setUser(userData);
      localStorage.setItem('token', newToken);
      
      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Registration failed' 
      };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const updateProfile = async (updates) => {
    try {
      const response = await axios.put('http://localhost:5001/api/auth/profile', updates);
      setUser(response.data.user);
      return { success: true };
    } catch (error) {
      console.error('Profile update error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Profile update failed' 
      };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      await axios.put('http://localhost:5001/api/auth/change-password', {
        currentPassword,
        newPassword
      });
      return { success: true };
    } catch (error) {
      console.error('Password change error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Password change failed' 
      };
    }
  };

  // Saved Places Functions
  const savePlace = async (placeData) => {
    try {
      const response = await axios.post('http://localhost:5001/api/auth/save-place', placeData);
      await fetchSavedPlaces(); // Refresh the list
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Save place error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to save place' 
      };
    }
  };

  const fetchSavedPlaces = async () => {
    try {
      console.log('🔍 Fetching saved places...');
      const response = await axios.get('http://localhost:5001/api/auth/saved-places');
      console.log('📋 Saved places response:', response.data);
      setSavedPlaces(response.data.savedPlaces);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('❌ Fetch saved places error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch saved places' 
      };
    }
  };

  const deleteSavedPlace = async (placeId) => {
    try {
      await axios.delete(`http://localhost:5001/api/auth/saved-places/${placeId}`);
      await fetchSavedPlaces(); // Refresh the list
      return { success: true };
    } catch (error) {
      console.error('Delete saved place error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to delete saved place' 
      };
    }
  };

  const checkIfPlaceSaved = async (placeId) => {
    try {
      const response = await axios.get(`http://localhost:5001/api/auth/saved-places/check/${placeId}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Check saved place error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to check saved place' 
      };
    }
  };

  // Load saved places when user is authenticated
  useEffect(() => {
    if (user && token) {
      fetchSavedPlaces();
    } else {
      setSavedPlaces([]);
    }
  }, [user, token]);

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    savedPlaces,
    savePlace,
    fetchSavedPlaces,
    deleteSavedPlace,
    checkIfPlaceSaved,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 