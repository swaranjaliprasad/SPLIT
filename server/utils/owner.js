const STORAGE_KEY = "split-owner-token";
let fallbackToken = null; // used only if the browser blocks storage

// 24 random bytes written as 48 hex characters
function makeToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// This browser's private token. Made once, then reused every visit.
export function getOwnerToken() {
  try {
    let token = localStorage.getItem(STORAGE_KEY);
    if (!token) {
      token = makeToken();
      localStorage.setItem(STORAGE_KEY, token);
    }
    return token;
  } catch {
    // storage is blocked: use a token that lasts until the tab closes
    if (!fallbackToken) fallbackToken = makeToken();
    return fallbackToken;
  }
}