/**
 * Authentication Controller
 * 
 * Handles the HTTP request/response cycle for all authentication-related routes.
 * Acts as the bridge between the routing layer and the business logic services.
 */

const authService = require('../services/auth/authService');
const mfaService = require('../services/mfa/mfaService');
const sessionService = require('../services/sessions/sessionService');
const logService = require('../services/logs/logService');
const redisClient = require('../config/redis');

/**
 * Helper utility to extract the client's IP address from the request.
 * Useful for rate limiting and logging purposes.
 */
const getClientIp = (req) => {
  return req.headers['x-forwarded-for'] || req.socket.remoteAddress;
};

/**
 * Register a new user
 * Flow: Validate input -> Hash password -> Save to DB -> Return success
 */
exports.register = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // 1. Basic input validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // 2. Delegate to authService to handle password hashing and DB insertion
    const user = await authService.registerUser(email, password);
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (err) {
    // Check for PostgreSQL unique constraint violation on the email column
    if (err.code === '23505') { 
      return res.status(409).json({ error: 'Email already exists' });
    }
    // Pass unexpected errors to the global error handler
    next(err);
  }
};

/**
 * Login a user
 * Flow: Rate limiting check -> Validate credentials -> 
 *       If MFA enabled, trigger MFA code generation.
 *       If MFA disabled, create session and return JWT token.
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ip = getClientIp(req);
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // --- Rate Limiting Logic ---
    // Protects against brute-force attacks by limiting login attempts per IP.
    // Uses Redis for fast read/write atomic operations.
    const rlKey = `ratelimit:login:${ip}`;
    const attempts = await redisClient.incr(rlKey); // Increment attempt count
    if (attempts === 1) {
      // Set an expiry of 60 seconds on the first attempt
      await redisClient.expire(rlKey, 60);
    }
    
    // Limit to 5 attempts per minute
    if (attempts > 5) {
      // Log the rate limit failure for audit/AI analysis
      await logService.logAuthEvent(null, 'LOGIN_ATTEMPT', 'FAIL', 'Too many attempts', ip, { email, userAgent });
      return res.status(429).json({ error: 'Too many login attempts. Try again in a minute.' });
    }

    // --- Credential Validation ---
    // Fetches the user by email and compares the hashed password.
    const user = await authService.validateCredentials(email, password);
    if (!user) {
      await logService.logAuthEvent(null, 'LOGIN_ATTEMPT', 'FAIL', 'Invalid password', ip, { email, userAgent });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // --- MFA Check ---
    // If the user has MFA enabled, do NOT issue a session yet.
    // Instead, generate a temporary OTP and inform the client to proceed to the MFA step.
    if (user.is_mfa_enabled) {
      const code = await mfaService.generateAndStoreOTP(user.id);
      // In a real production app, this code would be sent via Email or SMS here.
      // For this demo, it's logged to the console.
      console.log(`[MFA] OTP for ${user.email} is: ${code}`); 
      return res.status(200).json({ requiresMfa: true, userId: user.id, message: 'OTP generated. Check console.' });
    }

    // --- Success Flow (No MFA) ---
    // Create a secure session (JWT + Redis + Postgres)
    const token = await sessionService.createSession(user.id, ip, userAgent);
    await logService.logAuthEvent(user.id, 'LOGIN_ATTEMPT', 'SUCCESS', 'Login successful', ip, { userAgent });
    
    // Clear the rate limit counter upon successful login
    await redisClient.del(rlKey);

    // Return the session token to the client
    res.status(200).json({ token, user: { id: user.id, email: user.email, is_mfa_enabled: user.is_mfa_enabled } });
  } catch (err) {
    next(err);
  }
};

/**
 * Verify MFA Code
 * Flow: Validate OTP -> If valid, create final session -> Return JWT token.
 */
exports.verifyMfa = async (req, res, next) => {
  try {
    const { userId, code } = req.body;
    const ip = getClientIp(req);
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // Verify the OTP against the Redis store
    const isValid = await mfaService.verifyOTP(userId, code);
    if (!isValid) {
      await logService.logAuthEvent(userId, 'MFA_VERIFY', 'FAIL', 'OTP expired or invalid', ip, { userAgent });
      return res.status(401).json({ error: 'Invalid or expired OTP' });
    }

    // --- Success Flow (MFA Verified) ---
    // Now that the second factor is verified, create the actual session token
    const token = await sessionService.createSession(userId, ip, userAgent);
    await logService.logAuthEvent(userId, 'MFA_VERIFY', 'SUCCESS', 'OTP verified', ip, { userAgent });

    // Fetch the user object to send back to the client
    const user = await authService.getUserById(userId);

    res.status(200).json({ token, user: { id: user.id, email: user.email, is_mfa_enabled: user.is_mfa_enabled } });
  } catch (err) {
    next(err);
  }
};

/**
 * Logout User
 * Flow: Invalidate the current session -> Return success.
 */
exports.logout = async (req, res, next) => {
  try {
    // req.user and req.token are populated by the authMiddleware
    const { userId } = req.user;
    const token = req.token;
    const ip = getClientIp(req);
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // Destroy the session in DB and remove it from Redis cache
    await sessionService.invalidateSession(userId, token);
    await logService.logAuthEvent(userId, 'LOGOUT', 'SUCCESS', 'Logged out', ip, { userAgent });

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};
