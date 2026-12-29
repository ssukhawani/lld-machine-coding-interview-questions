// Interview question: allow 5 requests per user, refilling 1 token per second. Which requests pass?

interface Clock { now(): number }

class TokenBucket {
  private tokens: number;
  private last: number;
  constructor(private capacity: number, private refillPerSec: number, private clock: Clock) {
    this.tokens = capacity;
    this.last = clock.now();
  }
  tryTake(): boolean {
    const now = this.clock.now();
    this.tokens = Math.min(this.capacity, this.tokens + ((now - this.last) / 1000) * this.refillPerSec);
    this.last = now;
    if (this.tokens >= 1) { this.tokens -= 1; return true; }
    return false;
  }
}

class RateLimiter {
  private buckets = new Map<string, TokenBucket>(); // one bucket per user (Redis in production)
  constructor(private make: () => TokenBucket) {}
  allow(userId: string) {
    if (!this.buckets.has(userId)) this.buckets.set(userId, this.make());
    return this.buckets.get(userId)!.tryTake();
  }
}

let t = 0;
const clock: Clock = { now: () => t };
const limiter = new RateLimiter(() => new TokenBucket(5, 1, clock));

const burst = Array.from({ length: 7 }, () => (limiter.allow('u1') ? '✓' : '✗ 429'));
console.log('7 requests at t=0s:  ', burst.join(' '));
t = 2000;
const later = Array.from({ length: 3 }, () => (limiter.allow('u1') ? '✓' : '✗ 429'));
console.log('3 requests at t=2s:  ', later.join(' '));
console.log('other user at t=2s:  ', limiter.allow('u2') ? '✓' : '✗ 429');
