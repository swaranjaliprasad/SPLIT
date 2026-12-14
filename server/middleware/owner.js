const pool = require("../db");

// Every request must carry this browser's private key (sent by the React app).
function requireOwner(req, res, next) {
  const token = req.get("x-owner-token");
  if (!token || !/^[A-Za-z0-9_-]{20,100}$/.test(token)) {
    return res.status(401).json({ error: "Missing or invalid owner key" });
  }
  req.ownerToken = token;
  next();
}

// For any URL that starts with /trips/<id>, the trip must belong to this browser.
// We answer "not found" (not "forbidden"), so strangers cannot tell a trip exists.
async function requireTripOwner(req, res, next) {
  const tripId = Number(req.params.tripId);
  if (!Number.isInteger(tripId) || tripId <= 0) {
    return res.status(400).json({ error: "Invalid trip id" });
  }

  try {
    const result = await pool.query(
      "SELECT id FROM trips WHERE id = $1 AND owner_token = $2",
      [tripId, req.ownerToken]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Trip not found" });
    }
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on the server" });
  }
}

module.exports = { requireOwner, requireTripOwner };