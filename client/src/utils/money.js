// Converts what a user types (rupees) into whole paise.
// "400" -> 40000, "8.50" -> 850, "8.5" -> 850, "1,110" -> 111000
export function rupeesToPaise(input) {
  const text = String(input).trim().replace(/,/g, "");

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    throw new Error("Enter a valid amount in rupees, with at most 2 decimal places");
  }

  const [rupees, decimals = ""] = text.split(".");
  const paise = decimals.padEnd(2, "0");
  return Number(rupees) * 100 + Number(paise);
}

// Converts whole paise into text for the screen.
// 40000 -> "₹400.00", 111000 -> "₹1,110.00"
export function formatRupees(paise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);
}

// Converts paise into text for an input box, using whole numbers only.
// 49800 -> "498", 49850 -> "498.50"
export function paiseToRupeesText(paise) {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return rest === 0 ? String(rupees) : `${rupees}.${String(rest).padStart(2, "0")}`;
}