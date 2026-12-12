const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  console.error("STOP: DATABASE_URL is empty. Check server/.env is saved and has a line starting with DATABASE_URL=");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

module.exports = pool;