const cache = new Map();
const cacheTtlMs = 30_000;

export function getCachedResponse(key) {
  const cached = cache.get(key);

  if (!cached || cached.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }

  return cached.value;
}

export function setCachedResponse(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + cacheTtlMs });
}

export function clearResponseCache() {
  cache.clear();
}
