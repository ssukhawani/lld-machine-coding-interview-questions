// Follow-up: add a TTL. Entries expire lazily on read. How do you test it without waiting?
// (Short version using the Map ordering trick; the interview answer is the linked list in the previous file.)

interface Clock { now(): number }

class TtlLruCache<K, V> {
  private map = new Map<K, { value: V; expiresAt: number }>();
  constructor(private capacity: number, private ttlMs: number, private clock: Clock) {}

  get(key: K): V | undefined {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (e.expiresAt <= this.clock.now()) { this.map.delete(key); return undefined; } // lazy expiry
    this.map.delete(key); this.map.set(key, e); // move to most recent
    return e.value;
  }
  put(key: K, value: V, ttlMs = this.ttlMs) {
    this.map.delete(key);
    this.map.set(key, { value, expiresAt: this.clock.now() + ttlMs });
    if (this.map.size > this.capacity) this.map.delete(this.map.keys().next().value!); // oldest
  }
}

// A fake clock the test moves by hand
let t = 0;
const fakeClock: Clock = { now: () => t };
const sessions = new TtlLruCache<string, string>(100, 1000, fakeClock);

sessions.put('u42', 'session-abc');
t = 999;  console.log('at 999 ms :', sessions.get('u42'));
t = 1000; console.log('at 1000 ms:', sessions.get('u42'));
sessions.put('u7', 'short', 50);
t = 1049; console.log('custom ttl 50, at +49:', sessions.get('u7'));
t = 1050; console.log('custom ttl 50, at +50:', sessions.get('u7'));
