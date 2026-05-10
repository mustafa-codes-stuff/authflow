/**
 * Authentication Middleware
 * 
 * Protects routes by requiring a valid session.
 * Implements a dual-layer security check:
 * 1. Cryptographic check: Is the JWT structurally valid and signed by us?
 * 2. State check: Is the session actually active in Redis (not revoked/logged out)?
 */

const jwt = require('jsonwebtoken');
const sessionService = require('../services/sessions/sessionService');

/**
 * Express middleware to verify JWT token and session validity.
 * Attach this to any route that requires a logged-in user.
 */
async function authenticateToken(req, res, next) {
  // Extract the token from the "Authorization: Bearer <token>" header
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; 

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    // 1. Cryptographic Check: Verify the JWT signature
    // If the token is modified, expired, or signed with a different key, this throws an error.
    const decoded = jwt.verify(token, sessionService.JWT_SECRET);
    
    // 2. State Check: Check if session is still valid in Redis
    // This allows us to instantly revoke a user's session even if the JWT hasn't expired yet.
    const isValid = await sessionService.isSessionValid(decoded.userId, token);
    if (!isValid) {
      return res.status(401).json({ error: 'Session expired or invalid.' });
    }

    // Attach the decoded payload (and the raw token) to the request object
    // so downstream controllers know who made the request.
    req.user = decoded; // Contains { userId: ... }
    req.token = token;
    
    // Proceed to the next middleware or route handler
    next();
  } catch (err) {
    // Catch-all for JWT errors (e.g., TokenExpiredError, JsonWebTokenError)
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
}

module.exports = authenticateToken;
