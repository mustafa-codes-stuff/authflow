// server/src/config/db.js
const { Pool } = require('pg');
require('dotenv').config();

// Default config will connect using the standard environment variables:
// PGHOST, PGUSER, PGDATABASE, PGPASSWORD, PGPORT
// If DB_HOST etc are used, we map them here:
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'yourpassword',
  database: process.env.DB_NAME || 'authflow'
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle pg client', err);
  process.exit(-1);
});

module.exports = pool;
