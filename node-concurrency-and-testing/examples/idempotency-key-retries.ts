// Interview question: the mobile app times out and retries "pay ₹500". How do you charge only once?

type Result = { status: number; body: string };
const charges: string[] = [];
const seen = new Map<string, Result>(); // in production: a unique index or Redis, with an expiry

function pay(idempotencyKey: string, amount: number): Result {
  const cached = seen.get(idempotencyKey);
  if (cached) return { ...cached, body: cached.body + ' (replayed, not charged again)' };
  charges.push(`₹${amount}`);
  const result = { status: 201, body: `charged ₹${amount}, payment #${charges.length}` };
  seen.set(idempotencyKey, result);
  return result;
}

const show = (r: Result) => `${r.status} ${r.body}`;
console.log('try 1:', show(pay('order-77-pay', 500)));
console.log('retry:', show(pay('order-77-pay', 500)));
console.log('retry:', show(pay('order-77-pay', 500)));
console.log('new order:', show(pay('order-78-pay', 300)));
console.log('total charges:', charges);
