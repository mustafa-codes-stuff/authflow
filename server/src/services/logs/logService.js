const pool = require('../../config/db');

/**
 * Creates an auth log entry.
 */
async function logAuthEvent(userId, eventType, status, reason, ip, metadata = {}) {
  await pool.query(
    'INSERT INTO auth_logs (user_id, event_type, status, reason, ip, metadata) VALUES ($1, $2, $3, $4, $5, $6)',
    [userId, eventType, status, reason, ip, JSON.stringify(metadata)]
  );
}

/**
 * Retrieves latest 50 auth logs.
 */
async function getLatestLogs() {
  const result = await pool.query(
    'SELECT * FROM auth_logs ORDER BY created_at DESC LIMIT 50'
  );
  return result.rows;
}

/**
 * Retrieves logs for a specific user.
 */
async function getUserLogs(userId) {
  const result = await pool.query(
    'SELECT * FROM auth_logs WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return result.rows;
}

module.exports = {
  logAuthEvent,
  getLatestLogs,
  getUserLogs
};
