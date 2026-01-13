import React, { useState } from "react";
import axios from "axios";

const DistanceDisplay = () => {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [result, setResult] = useState(null);

  const getDirections = async () => {
    try {
      const response = await axios.get("http://localhost:5002/api/directions", {
        params: { origin, destination },
      });
      setResult(response.data);
    } catch (error) {
      console.error("Error fetching directions:", error);
      alert("Something went wrong. Check console.");
    }
  };

  return (
    <div className="p-4 bg-gray-100 rounded-lg shadow-md max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-2">Pathfinder Distance Finder</h2>
      <input
        className="border p-2 w-full mb-2"
        placeholder="Enter origin"
        value={origin}
        onChange={(e) => setOrigin(e.target.value)}
      />
      <input
        className="border p-2 w-full mb-2"
        placeholder="Enter destination"
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
      />
      <button
        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        onClick={getDirections}
      >
        Get Directions
      </button>

      {result && (
        <div className="mt-4 animate-fadeIn flex items-center justify-center gap-10">
          <div className="bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 text-white px-6 py-3 rounded-2xl shadow-xl transform hover:scale-105 transition duration-300 ease-in-out">
            <div className="text-sm font-semibold flex items-center gap-2">
              📏 Distance:
              <span className="text-lg font-bold">{result.distance_km} km</span>
            </div>
          </div>
          <div className="bg-gradient-to-r from-blue-400 via-cyan-500 to-green-400 text-white px-6 py-3 rounded-2xl shadow-xl transform hover:scale-105 transition duration-300 ease-in-out">
            <div className="text-sm font-semibold flex items-center gap-2">
              ⏱ Duration:
              <span className="text-lg font-bold">{result.duration_hr} hours</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DistanceDisplay;
