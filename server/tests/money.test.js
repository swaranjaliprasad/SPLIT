const test = require("node:test");
const assert = require("node:assert");
const { rupeesToPaise, formatRupees } = require("../utils/money");

test("whole rupees convert to paise", () => {
  assert.strictEqual(rupeesToPaise("400"), 40000);
  assert.strictEqual(rupeesToPaise(400), 40000);
});

test("decimals convert correctly", () => {
  assert.strictEqual(rupeesToPaise("8.50"), 850);
  assert.strictEqual(rupeesToPaise("8.5"), 850);
  assert.strictEqual(rupeesToPaise("0.07"), 7);
  assert.strictEqual(rupeesToPaise("1.15"), 115); // 1.15 * 100 in plain JS gives 114.99999...
});

test("commas and spaces are accepted", () => {
  assert.strictEqual(rupeesToPaise("1,110"), 111000);
  assert.strictEqual(rupeesToPaise("  250 "), 25000);
});

test("bad input is rejected", () => {
  assert.throws(() => rupeesToPaise("8.555"));
  assert.throws(() => rupeesToPaise("abc"));
  assert.throws(() => rupeesToPaise("-5"));
  assert.throws(() => rupeesToPaise(""));
});

test("paise display as rupees", () => {
  assert.strictEqual(formatRupees(40000), "₹400.00");
  assert.strictEqual(formatRupees(111000), "₹1,110.00");
});