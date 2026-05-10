/**
 * Authentication Service
 * 
 * Contains core business logic for user creation and validation.
 * Interacts directly with the PostgreSQL database and handles cryptographic operations.
 */

const pool = require('../../config/db');
const bcrypt = require('bcryptjs');

/**
 * Registers a new user.
 * 
 * Flow:
 * 1. Hashes the plaintext password using bcrypt with a work factor (salt rounds) of 10.
 *    This is a standard, secure way to store passwords (protects against rainbow tables).
 * 2. Inserts the new user into the 'users' table in PostgreSQL.
 * 3. Uses 'RETURNING' to immediately get back the newly created user's core info.
 * 
 * @param {string} email - The user's email address
 * @param {string} plainPassword - The raw password provided by the user
 * @returns {Object} The created user record (id, email, is_mfa_enabled)
 */
async function registerUser(email, plainPassword) {
  // Hash the password asynchronously to avoid blocking the Node.js event loop
  const hash = await bcrypt.hash(plainPassword, 10);
  
  // Parameterized query ($1, $2) prevents SQL injection
  const result = await pool.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, is_mfa_enabled',
    [email, hash]
  );
  
  return result.rows[0];
}

/**
 * Validates user credentials during the login process.
 * 
 * Flow:
 * 1. Looks up the user by email in the database.
 * 2. If the user exists, compares the provided plaintext password against the stored bcrypt hash.
 * 
 * @param {string} email - The email to look up
 * @param {string} plainPassword - The password to verify
 * @returns {Object|null} The user object if valid, otherwise null.
 */
async function validateCredentials(email, plainPassword) {
  // 1. Fetch user record
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  
  // Return early if no user is found to prevent timing attacks or unnecessary hashing
  if (!user) {
    return null;
  }

  // 2. Cryptographically verify the password
  // bcrypt.compare automatically extracts the salt from the stored hash
  const isValid = await bcrypt.compare(plainPassword, user.password_hash);
  if (!isValid) {
    return null;
  }
  
  return user;
}

/**
 * Retrieves basic user profile information by ID.
 * Excludes sensitive information like password_hash.
 * 
 * @param {string|number} id - The user's database ID
 * @returns {Object} User profile data
 */
async function getUserById(id) {
  const result = await pool.query('SELECT id, email, is_mfa_enabled, status FROM users WHERE id = $1', [id]);
  return result.rows[0];
}

module.exports = {
  registerUser,
  validateCredentials,
  getUserById
};
