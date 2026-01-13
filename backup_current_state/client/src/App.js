import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MapComponent from './components/MapComponent';
import Login from './components/Login';
import Register from './components/Register';
import { AuthProvider, useAuth } from './context/AuthContext';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 dark:border-gray-700"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }
  
  return children;
};

// Main App Component
const AppContent = () => {
  const { isAuthenticated, user, logout, savedPlaces } = useAuth();
  const [showAuth, setShowAuth] = useState('login'); // 'login' or 'register'
  const [showAuthPage, setShowAuthPage] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showSavedPlaces, setShowSavedPlaces] = useState(false);
  
  // Persist dark mode in localStorage
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Click outside handler for dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserDropdown && !event.target.closest('[data-user-dropdown]')) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUserDropdown]);

  // If showing auth page, display the login/register forms
  if (showAuthPage) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-300">
        <AnimatePresence mode="wait">
          {showAuth === 'login' ? (
            <Login key="login" onSwitchToRegister={() => setShowAuth('register')} onClose={() => setShowAuthPage(false)} />
          ) : (
            <Register key="register" onSwitchToLogin={() => setShowAuth('login')} onClose={() => setShowAuthPage(false)} />
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Always show the main app, but with conditional features based on authentication
  return (
    <div className="min-h-screen bg-transparent text-gray-900 dark:text-white transition-colors duration-300">

      {/* Animated Main Content */}
      <motion.main
        className="relative"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8 }}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          <MapComponent 
            darkMode={darkMode} 
            setDarkMode={setDarkMode} 
            showAuthPage={showAuthPage}
            setShowAuthPage={setShowAuthPage}
            showSavedPlaces={showSavedPlaces}
            setShowSavedPlaces={setShowSavedPlaces}
          />
        </motion.div>
      </motion.main>
    </div>
  );
};

// Main App with AuthProvider
function App() {
  return (
    <AuthProvider>
      <Router>
        <ProtectedRoute>
          <AppContent />
        </ProtectedRoute>
      </Router>
    </AuthProvider>
  );
}

export default App;
