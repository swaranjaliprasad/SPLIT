const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const { Pool, types } = require("pg");

// Postgres sends BIGINT (type 20) and NUMERIC (type 1700) as text.
// Convert them to real numbers so our paise math works.
types.setTypeParser(20, (value) => parseInt(value, 10));
types.setTypeParser(1700, (value) => parseFloat(value));

if (!process.env.DATABASE_URL) {
  console.error("STOP: DATABASE_URL is empty. Check server/.env is saved and has a line starting with DATABASE_URL=");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

module.exports = pool;