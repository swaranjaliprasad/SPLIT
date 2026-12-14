require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");
const { requireOwner, requireTripOwner } = require("./middleware/owner");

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

// Everything under /trips needs the browser's key...
app.use("/trips", requireOwner);
// ...and anything under /trips/<id> must belong to that key
app.use("/trips/:tripId", requireTripOwner);

app.use("/trips", require("./routes/trips"));
app.use("/trips", require("./routes/expenses"));
app.use("/trips", require("./routes/settlements"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, (err) => {
  if (err) {
    console.error(`Could not start on port ${PORT}:`, err.message);
    console.error("Another server is probably still running on this port. Stop it and try again.");
    process.exit(1);
  }
  console.log(`Server listening on ${PORT}`);
});