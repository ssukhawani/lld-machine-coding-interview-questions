// Interview question: "How would you test this?" Write a unit test with fakes, no framework.

import { test } from 'node:test';
import assert from 'node:assert/strict';

class NotFoundError extends Error { name = 'NotFoundError'; }

interface Clock { now(): number }
interface CouponRepo { find(code: string): { code: string; expiresAt: number; percent: number } | undefined }

// The class under test gets everything it depends on from its constructor
class CouponService {
  constructor(private repo: CouponRepo, private clock: Clock) {}
  apply(code: string, amount: number): number {
    const c = this.repo.find(code);
    if (!c) throw new NotFoundError(`coupon ${code} not found`);
    if (c.expiresAt <= this.clock.now()) return amount; // expired: no discount
    return amount * (1 - c.percent / 100);
  }
}

// Fakes: tiny hand-written objects, no mocking library
const repo: CouponRepo = { find: (code) => (code === 'NEW10' ? { code, expiresAt: 1000, percent: 10 } : undefined) };
const clockAt = (t: number): Clock => ({ now: () => t });

test('applies 10% before expiry', () => {
  assert.equal(new CouponService(repo, clockAt(999)).apply('NEW10', 500), 450);
});
test('no discount after expiry, by moving the fake clock', () => {
  assert.equal(new CouponService(repo, clockAt(1000)).apply('NEW10', 500), 500);
});
test('throws a typed error for an unknown code', () => {
  assert.throws(() => new CouponService(repo, clockAt(0)).apply('NOPE', 500), NotFoundError);
});
