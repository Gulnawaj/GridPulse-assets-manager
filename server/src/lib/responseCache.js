const cache = new Map();
const cacheTtlMs = 30_000;
const MAX_ENTRIES = 100;

export function getCachedResponse(key) {
  const cached = cache.get(key);

  if (!cached || cached.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }

  return cached.value;
}

export function setCachedResponse(key, value) {
  if (!cache.has(key) && cache.size >= MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }

  cache.set(key, { value, expiresAt: Date.now() + cacheTtlMs });
}

export function clearResponseCache() {
  cache.clear();
}
