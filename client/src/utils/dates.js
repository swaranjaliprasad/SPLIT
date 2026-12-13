// "2026-12-12T11:25:09.441Z" -> "12 Dec 2026"
export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}