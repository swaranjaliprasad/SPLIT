// Converts what a user types (rupees) into whole paise.
// It reads the text digit by digit instead of multiplying decimals,
// so there is no floating-point error at all.
// "400" -> 40000, "8.50" -> 850, "8.5" -> 850, "1,110" -> 111000
function rupeesToPaise(input) {
  const text = String(input).trim().replace(/,/g, "");

  // digits, optionally followed by a dot and 1 or 2 digits
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    throw new Error("Enter a valid amount in rupees, with at most 2 decimal places");
  }

  const [rupees, decimals = ""] = text.split(".");
  const paise = decimals.padEnd(2, "0"); // "5" becomes "50"
  return Number(rupees) * 100 + Number(paise);
}

// Converts whole paise into text for the screen.
// 40000 -> "₹400.00", 111000 -> "₹1,110.00"
function formatRupees(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);
}

module.exports = { rupeesToPaise, formatRupees };