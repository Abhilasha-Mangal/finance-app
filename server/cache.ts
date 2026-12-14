interface Entry<T> {
  value: T;
  storedAt: number;
  expiresAt: number;
}

export interface CacheHit<T> {
  value: T;
  fresh: boolean;
  storedAt: number;
}

/** In-memory TTL cache that also keeps expired entries so they can be served stale when upstream fails. */
export class TtlCache<T> {
  private readonly store = new Map<string, Entry<T>>();

  constructor(
    private readonly now: () => number = Date.now,
    private readonly maxEntries = 500,
  ) {}

  get(key: string): CacheHit<T> | undefined {
    const e = this.store.get(key);
    if (!e) return undefined;
    return { value: e.value, fresh: this.now() < e.expiresAt, storedAt: e.storedAt };
  }

  set(key: string, value: T, ttlMs: number): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    const t = this.now();
    this.store.set(key, { value, storedAt: t, expiresAt: t + ttlMs });
  }

  clear(): void {
    this.store.clear();
  }
}
