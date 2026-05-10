/**
 * Main Express Application Setup
 * 
 * This file acts as the entry point for the backend logic. It initializes the Express app,
 * sets up global middleware (like CORS for cross-origin requests and JSON body parsing),
 * and defines the main routing structure.
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: '../../.env' }); // Load environment variables from the root .env file

// Import Route Handlers
// These modules define the specific endpoints for each feature area.
const authRoutes = require('./routes/authRoutes');
const logRoutes = require('./routes/logRoutes');
const aiRoutes = require('./routes/aiRoutes');

// Import Global Error Handler
// Catch-all middleware for errors thrown in the routes.
const errorHandler = require('./middleware/errorHandler');

const app = express();

// --- Global Middleware ---
// CORS: Allows the frontend (running on a different port/domain) to communicate with this API.
app.use(cors());
// JSON Parsing: Automatically parses incoming request bodies with 'application/json' content-type into req.body.
app.use(express.json());

// --- Routing ---
// Base URL mappings to specific routers
app.use('/auth', authRoutes); // Handles /register, /login, /verify-mfa, /logout
app.use('/logs', logRoutes);  // Handles fetching authentication logs
app.use('/ai', aiRoutes);     // Handles the AI analysis of the logs

// --- Error Handling ---
// Placed after all routes to catch any next(err) calls.
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

// Start the server only if this file is executed directly (not when imported for testing)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
