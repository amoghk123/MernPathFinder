# 🧭 PATHFINDER - Smart Navigation & Route Planning

A modern web application for route planning with MongoDB authentication system. Unregistered users can only manually enter locations, while registered users get access to GPS location and adding stops.

## ✨ Features

### For Unregistered Users (Guest Mode)
- Manual location entry for route planning
- Basic route calculation
- Search places functionality
- View route information

### For Registered Users (Premium Features)
- ✅ GPS location detection
- ✅ Add multiple stops to routes
- ✅ Advanced route planning
- ✅ User profile management
- ✅ Persistent login sessions

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud)
- OpenRouteService API key
- OpenWeatherMap API key (optional)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd MERN-PATHFINDER
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install client dependencies**
   ```bash
   cd ../client
   npm install
   ```

4. **Environment Setup**

       Create `.env` file in the server directory:
    ```env
    # Server Configuration
    PORT=5001
    NODE_ENV=development

    # MongoDB Configuration
    MONGODB_URI=mongodb://localhost:27017/pathfinder

    # JWT Secret (generate a strong secret for production)
    JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

    # OpenRouteService API Key
    ORS_API_KEY=your-ors-api-key-here

    # OpenWeatherMap API Key (for weather data)
    OPENWEATHER_API_KEY=your-openweather-api-key-here
    ```

    Create `.env` file in the client directory:
    ```env
    REACT_APP_API_URL=http://localhost:5001
    REACT_APP_ORS_API_KEY=your-ors-api-key-here
    REACT_APP_OPENWEATHER_API_KEY=your-openweather-api-key-here
    ```

5. **Start MongoDB**
   ```bash
   # If using local MongoDB
   mongod
   
   # Or use MongoDB Atlas (cloud)
   # Update MONGODB_URI in .env
   ```

6. **Start the application**

   Terminal 1 - Start server:
   ```bash
   cd server
   npm run dev
   ```

   Terminal 2 - Start client:
   ```bash
   cd client
   npm start
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:5001

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (protected)
- `PUT /api/auth/profile` - Update user profile (protected)
- `PUT /api/auth/change-password` - Change password (protected)
- `POST /api/auth/logout` - Logout (protected)

### Route Planning
- `POST /api/directions` - Get route with coordinates
- `GET /api/directions` - Get route with origin/destination strings

## 🗄️ Database Schema

### User Model
```javascript
{
  username: String (required, unique),
  email: String (required, unique),
  password: String (required, hashed),
  createdAt: Date,
  lastLogin: Date,
  isActive: Boolean
}
```

## 🔐 Authentication Flow

1. **Guest Users**
   - Can access basic route planning
   - Manual location entry only
   - No GPS or stops functionality

2. **Registered Users**
   - Full access to all features
   - JWT token-based authentication
   - Persistent sessions

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **express-rate-limit** - Rate limiting

### Frontend
- **React** - UI library
- **React Router** - Routing
- **Framer Motion** - Animations
- **Leaflet** - Maps
- **Axios** - HTTP client
- **React Icons** - Icons

## 📱 Features Breakdown

### Route Planning
- Manual location entry (all users)
- GPS location detection (registered users only)
- Multiple stops support (registered users only)
- Real-time route calculation
- Distance and duration display

### User Management
- User registration and login
- Profile management
- Password change functionality
- Session persistence

### Map Features
- Interactive map with multiple themes
- Place search and suggestions
- Weather information for locations
- Animated route display

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Rate limiting on auth endpoints
- Input validation and sanitization
- CORS configuration
- Environment variable protection

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB (Atlas recommended for production)
2. Configure environment variables
3. Deploy to your preferred platform (Heroku, Vercel, etc.)

### Frontend Deployment
1. Update API URLs in environment variables
2. Build the application: `npm run build`
3. Deploy to your preferred platform

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, please open an issue in the repository or contact the development team.

---

**Note**: Make sure to replace all placeholder API keys with your actual keys before running the application. 