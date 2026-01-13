import React from 'react';
import { motion } from 'framer-motion';
import { FaSun, FaMoon } from 'react-icons/fa';

const ToggleTheme = ({ darkMode, setDarkMode }) => {
  const toggleTheme = () => {
    setDarkMode(!darkMode);
  };

  return (
    <motion.button
      onClick={toggleTheme}
      className="relative w-12 h-6 bg-gray-200 dark:bg-gray-700 rounded-full p-1 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      aria-label="Toggle dark mode"
    >
      <motion.div
        className="absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-md flex items-center justify-center"
        animate={{
          x: darkMode ? 24 : 0,
        }}
        transition={{
          type: "spring",
          stiffness: 500,
          damping: 30
        }}
      >
        <motion.div
          animate={{
            rotate: darkMode ? 180 : 0,
            scale: darkMode ? 1 : 0.8,
          }}
          transition={{
            duration: 0.3,
            ease: "easeInOut"
          }}
        >
          {darkMode ? (
            <FaMoon className="w-3 h-3 text-blue-600" />
          ) : (
            <FaSun className="w-3 h-3 text-yellow-500" />
          )}
        </motion.div>
      </motion.div>
      
      {/* Background gradient */}
      <motion.div
        className="absolute inset-0 rounded-full opacity-0 dark:opacity-100 transition-opacity duration-300"
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
        }}
      />
    </motion.button>
  );
};

export default ToggleTheme;
