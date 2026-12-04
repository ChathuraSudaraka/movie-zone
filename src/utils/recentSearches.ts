const KEY = "moviezone_recent_searches";
const MAX = 8;

export function getRecentSearches(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function addRecentSearch(query: string) {
  const others = getRecentSearches().filter(
    (item) => item.toLowerCase() !== query.toLowerCase()
  );
  try {
    localStorage.setItem(KEY, JSON.stringify([query, ...others].slice(0, MAX)));
  } catch {
    // Ignore storage errors
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Ignore storage errors
  }
}
