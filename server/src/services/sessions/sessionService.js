/**
 * Session Service
 * 
 * Handles the creation, validation, and invalidation of user sessions.
 * Implements a hybrid session architecture:
 * 1. JWT: Used for stateless, cryptographically verifiable client-side tokens.
 * 2. Redis: Used for fast, centralized session checking (allows instant invalidation of JWTs).
 * 3. PostgreSQL: Used for persistent audit trails and querying active sessions across the system.
 */

const pool = require('../../config/db');
const redisClient = require('../../config/redis');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
const SESSION_TTL = 86400; // 24 hours in seconds

/**
 * Creates a new session for a user.
 * 
 * Flow:
 * 1. Generates a signed JWT containing the user's ID.
 * 2. Stores the session metadata in PostgreSQL for long-term persistence/auditing.
 * 3. Stores a key-value pair in Redis mapping the specific JWT to the session.
 * 
 * @param {string} userId - The user's ID
 * @param {string} ipAddress - The client's IP address
 * @param {string} deviceInfo - The client's User-Agent string
 * @returns {string} The signed JWT token
 */
async function createSession(userId, ipAddress, deviceInfo) {
  // 1. Generate token payload
  // The token itself only contains the userId. It's signed with a secret so the client can't tamper with it.
  const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '24h' });
  const expiresAt = new Date(Date.now() + SESSION_TTL * 1000); // 24h from now
  
  const sessionId = uuidv4();

  // 2. Store in PostgreSQL
  // This provides a durable record of the session, useful for security audits and displaying "Active Devices" to the user.
  await pool.query(
    'INSERT INTO sessions (id, user_id, token, expires_at, ip_address, device_info) VALUES ($1, $2, $3, $4, $5, $6)',
    [sessionId, userId, token, expiresAt, ipAddress, deviceInfo]
  );

  // 3. Store in Redis for fast validation / invalidation
  // Key format: `session:{userId}:{token}`
  // By storing the specific token in Redis, we can instantly invalidate a session without waiting for the JWT to expire.
  // The 'EX' flag sets an automatic expiration on the Redis key, matching the JWT expiration.
  await redisClient.set(`session:${userId}:${token}`, sessionId, 'EX', SESSION_TTL);

  return token;
}

/**
 * Invalidates a session (Logout).
 * 
 * Removes the session from both Redis and PostgreSQL.
 * This effectively revokes the JWT, as subsequent requests will fail the Redis check.
 * 
 * @param {string} userId - The user's ID
 * @param {string} token - The JWT to invalidate
 */
async function invalidateSession(userId, token) {
  // Remove from Redis (Instant invalidation)
  await redisClient.del(`session:${userId}:${token}`);
  // Remove from DB (Cleanup persistence)
  await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
}

/**
 * Checks if a specific session is currently active.
 * 
 * Because validating against Postgres on every request is slow, we use Redis.
 * The auth middleware calls this after verifying the JWT signature.
 * 
 * @param {string} userId - The user's ID
 * @param {string} token - The JWT to check
 * @returns {boolean} True if the session exists in Redis
 */
async function isSessionValid(userId, token) {
  // Fast O(1) lookup in Redis memory cache
  const exists = await redisClient.get(`session:${userId}:${token}`);
  return !!exists;
}

module.exports = {
  createSession,
  invalidateSession,
  isSessionValid,
  JWT_SECRET
};
