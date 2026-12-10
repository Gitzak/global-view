const entries = new Map<string, { until: number; value: unknown }>();
export function readCache<T>(key: string): T | undefined {
  const entry = entries.get(key);
  if (!entry || entry.until < Date.now()) { entries.delete(key); return; }
  entries.delete(key); entries.set(key, entry);
  return entry.value as T;
}
export function writeCache(key: string, value: unknown, ttl: number) {
  entries.set(key, { value, until: Date.now() + ttl });
  while (entries.size > 100) entries.delete(entries.keys().next().value!);
}
export function forgetCache(key: string) { entries.delete(key); }
