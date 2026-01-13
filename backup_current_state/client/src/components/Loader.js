import React from 'react';

const Loader = () => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex flex-col justify-center items-center z-50">
    <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-blue-400 shadow-lg" style={{ boxShadow: '0 0 40px #6c5ce7, 0 0 80px #a29bfe' }}></div>
    <span className="mt-6 text-white text-xl font-semibold animate-pulse drop-shadow-lg">Finding the best route...</span>
  </div>
);

export default Loader;
