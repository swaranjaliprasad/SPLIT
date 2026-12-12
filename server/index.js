require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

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
    console.error("DB error:", err.code, err.message);
    res.status(500).json({ status: "error", message: err.message || String(err) });
  }
});

// /trips and /trips/:id/participants
app.use("/trips", require("./routes/trips"));
// /trips/:tripId/expenses
app.use("/trips", require("./routes/expenses"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});