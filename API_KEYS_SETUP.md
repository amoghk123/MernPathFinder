# API Keys Setup Guide

To enable all features of the Pathfinder application, you need to set up the following API keys:

## 1. OpenRouteService API Key
- **Purpose**: Geocoding, routing, and place search
- **Get it from**: https://openrouteservice.org/dev/#/signup
- **Add to**: Create a `.env` file in the `client` folder with:
  ```
  REACT_APP_ORS_API_KEY=your_ors_api_key_here
  ```

## 2. OpenWeatherMap API Key
- **Purpose**: Real-time weather data for searched places
- **Get it from**: https://openweathermap.org/api
- **Add to**: Add to the same `.env` file:
  ```
  REACT_APP_OPENWEATHER_API_KEY=your_openweather_api_key_here
  ```

## Setup Instructions:

1. **Create `.env` file** in the `client` folder
2. **Add both API keys** to the file
3. **Restart the development server** after adding the keys
4. **Test the features**:
   - Search for a place (e.g., "New York")
   - Check if weather and time appear correctly
   - Verify the red dotted boundary appears on the map

## Features that require API keys:

### With OpenRouteService API:
- ✅ Place search and geocoding
- ✅ Route calculation
- ✅ Map centering

### With OpenWeatherMap API:
- ✅ Real-time weather data
- ✅ Local time for searched places
- ✅ Weather icons and conditions

### Without API keys:
- ❌ Weather will show "Unknown" and "N/A"
- ❌ Time will show local browser time
- ✅ Map highlighting will still work
- ✅ Place search will work (if ORS key is set) 