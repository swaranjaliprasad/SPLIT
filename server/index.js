require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

try {
  const u = new URL(process.env.DATABASE_URL);
  console.log("DB host:", u.hostname, "| port:", u.port, "| user:", u.username);
} catch (e) {
  console.log("DATABASE_URL is missing or not a valid URL:", e.message);
}

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Trip Splitter API is running");
});

app.get("/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS time");
    res.json({ status: "ok", dbTime: result.rows[0].time });
  } catch (err) {
    console.error("DB error code:", err.code);
    console.error("DB error message:", err.message);
    console.error("DB error details:", err.errors);
    res.status(500).json({
      status: "error",
      code: err.code,
      message: err.message || String(err),
      details: err.errors ? err.errors.map((e) => e.message || e.code) : null,
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});