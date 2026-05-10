// server/src/db/seed.js
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function seed() {
  console.log('Starting seed process...');
  
  // 1. Run schema.sql to ensure tables exist
  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    await pool.query(schemaSql);
    console.log('Schema created or verified.');
  } catch (err) {
    console.error('Failed to run schema.sql:', err);
    process.exit(1);
  }

  // 2. Clear existing data
  await pool.query('TRUNCATE users, sessions, auth_logs, mfa_codes CASCADE;');
  console.log('Cleared existing data.');

  // 3. Create Users
  const passwordHash = await bcrypt.hash('demo1234', 10);
  
  const insertUserQuery = `
    INSERT INTO users (email, password_hash, is_mfa_enabled)
    VALUES ($1, $2, $3)
    RETURNING id, email;
  `;
  
  const resAlice = await pool.query(insertUserQuery, ['alice@demo.com', passwordHash, false]);
  const resBob = await pool.query(insertUserQuery, ['bob@demo.com', passwordHash, true]);
  
  const alice = resAlice.rows[0];
  const bob = resBob.rows[0];
  console.log('Created users Alice and Bob.');

  // 4. Create Auth Logs
  const logInsertQuery = `
    INSERT INTO auth_logs (user_id, event_type, status, reason, ip, metadata, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, NOW() - $7::interval)
  `;

  const ips = ['192.168.1.10', '192.168.1.11', '10.0.0.5', '172.16.0.2'];
  const logs = [
    { u: alice.id, type: 'LOGIN_ATTEMPT', status: 'SUCCESS', reason: 'Login successful', meta: { userAgent: 'Mozilla/5.0' }, d: '7 days' },
    { u: alice.id, type: 'LOGOUT', status: 'SUCCESS', reason: 'Logged out', meta: { userAgent: 'Mozilla/5.0' }, d: '6 days' },
    { u: bob.id, type: 'LOGIN_ATTEMPT', status: 'FAIL', reason: 'Invalid password', meta: { userAgent: 'Safari/14.0' }, d: '5 days' },
    { u: bob.id, type: 'LOGIN_ATTEMPT', status: 'SUCCESS', reason: 'Login successful', meta: { userAgent: 'Safari/14.0' }, d: '5 days' },
    { u: bob.id, type: 'MFA_VERIFY', status: 'FAIL', reason: 'OTP expired', meta: { userAgent: 'Safari/14.0' }, d: '5 days' },
    { u: bob.id, type: 'MFA_VERIFY', status: 'SUCCESS', reason: 'OTP verified', meta: { userAgent: 'Safari/14.0' }, d: '5 days' },
    { u: alice.id, type: 'LOGIN_ATTEMPT', status: 'FAIL', reason: 'Too many attempts', meta: { userAgent: 'Chrome/91' }, d: '4 days' },
    { u: alice.id, type: 'LOGIN_ATTEMPT', status: 'SUCCESS', reason: 'Login successful', meta: { userAgent: 'Chrome/91' }, d: '4 days' },
    { u: bob.id, type: 'LOGIN_ATTEMPT', status: 'SUCCESS', reason: 'Login successful', meta: { userAgent: 'Safari/14.0' }, d: '3 days' },
    { u: bob.id, type: 'MFA_VERIFY', status: 'SUCCESS', reason: 'OTP verified', meta: { userAgent: 'Safari/14.0' }, d: '3 days' },
    { u: bob.id, type: 'LOGOUT', status: 'SUCCESS', reason: 'Logged out', meta: { userAgent: 'Safari/14.0' }, d: '2 days' },
    { u: alice.id, type: 'LOGIN_ATTEMPT', status: 'SUCCESS', reason: 'Login successful', meta: { userAgent: 'Firefox/89' }, d: '2 days' },
    { u: alice.id, type: 'LOGOUT', status: 'SUCCESS', reason: 'Logged out', meta: { userAgent: 'Firefox/89' }, d: '1 day' },
    { u: bob.id, type: 'LOGIN_ATTEMPT', status: 'FAIL', reason: 'Invalid password', meta: { userAgent: 'Safari/14.0' }, d: '12 hours' },
    { u: bob.id, type: 'LOGIN_ATTEMPT', status: 'SUCCESS', reason: 'Login successful', meta: { userAgent: 'Safari/14.0' }, d: '11 hours' }
  ];

  for (let i = 0; i < logs.length; i++) {
    const l = logs[i];
    await pool.query(logInsertQuery, [
      l.u, l.type, l.status, l.reason, 
      ips[i % ips.length], JSON.stringify(l.meta), l.d
    ]);
  }
  
  console.log('Inserted 15 auth log records.');

  await pool.end();
  console.log('Seeding completed successfully.');
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
