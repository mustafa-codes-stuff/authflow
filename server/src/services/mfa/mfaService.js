/**
 * Multi-Factor Authentication (MFA) Service
 * 
 * Handles the generation, storage, and verification of One-Time Passwords (OTPs).
 * This adds a second layer of security (Something You Have) on top of the password.
 */

const pool = require('../../config/db');

/**
 * Generates a random 6-digit OTP and stores it in the database with an expiration time.
 * 
 * @param {string} userId - The ID of the user requesting MFA
 * @returns {string} The generated 6-digit code
 */
async function generateAndStoreOTP(userId) {
  // Generate a cryptographically insecure but functional 6-digit code for demo purposes
  // In a highly secure production app, you might use a library like 'crypto' for random bytes
  const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
  
  // Security best practice: OTPs should have a short lifespan to minimize the attack window
  // Expires in 5 minutes
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  // Store the code in PostgreSQL so it can be verified across different server instances
  await pool.query(
    'INSERT INTO mfa_codes (user_id, code, expires_at) VALUES ($1, $2, $3)',
    [userId, code, expiresAt]
  );
  
  // In a real app, integrate with an email provider (SendGrid) or SMS provider (Twilio) here.
  return code;
}

/**
 * Verifies an OTP provided by the user.
 * 
 * Flow:
 * 1. Checks if the code exists for the user.
 * 2. Checks if the code is NOT expired.
 * 3. Checks if the code has NOT been used before (prevents replay attacks).
 * 4. If valid, marks the code as used so it cannot be submitted again.
 * 
 * @param {string} userId - The user's ID
 * @param {string} code - The 6-digit code submitted by the user
 * @returns {boolean} True if the code is valid, false otherwise
 */
async function verifyOTP(userId, code) {
  const result = await pool.query(
    `SELECT id FROM mfa_codes 
     WHERE user_id = $1 AND code = $2 AND used = false AND expires_at > NOW()`,
    [userId, code]
  );
  
  if (result.rows.length === 0) {
    return false; // Code is invalid, expired, or already used
  }
  
  // Security best practice: Prevent Replay Attacks
  // Mark as used immediately after successful verification
  await pool.query('UPDATE mfa_codes SET used = true WHERE id = $1', [result.rows[0].id]);
  return true;
}

module.exports = {
  generateAndStoreOTP,
  verifyOTP
};
