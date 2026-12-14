const STORAGE_KEY = "splitit-owner-key";
let fallbackKey = null; // used only if the browser blocks storage

// 24 random bytes written as 48 hex characters
function makeKey() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// This browser's private key. Made once, then reused on every visit.
export function getOwnerToken() {
  try {
    let key = localStorage.getItem(STORAGE_KEY);
    if (!key) {
      key = makeKey();
      localStorage.setItem(STORAGE_KEY, key);
    }
    return key;
  } catch {
    // storage is blocked: use a key that lasts until the tab closes
    if (!fallbackKey) fallbackKey = makeKey();
    return fallbackKey;
  }
}