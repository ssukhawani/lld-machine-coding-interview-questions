# Node.js Concurrency and Testable Classes: LLD Interview Questions

The practical questions that come after the class diagram: "two users book the last seat at once", "the app retries the payment", "how would you test this?" and "where does this go in an Express app?". These are the parts most LLD courses skip, and the parts Node developers get wrong because they assume single-threaded means safe.

Run any example from the repo root: `npx tsx node-concurrency-and-testing/examples/<file>.ts`.

[← Back to all LLD interview questions](../README.md)

## Contents

1. [Node is single-threaded, so this wallet is safe, right?](#1-node-is-single-threaded-so-this-wallet-is-safe-right)
2. [Fix it in one process with an async mutex](#2-fix-it-in-one-process-with-an-async-mutex)
3. [Fix it across servers with optimistic locking](#3-fix-it-across-servers-with-optimistic-locking)
4. [Idempotency keys: charge once, however often the client retries](#4-idempotency-keys-charge-once-however-often-the-client-retries)
5. ["How would you test this?" Dependency injection with fakes](#5-how-would-you-test-this-dependency-injection-with-fakes)
6. [From LLD to a real Express module: routes, services, repositories](#6-from-lld-to-a-real-express-module-routes-services-repositories)

---

## 1. Node is single-threaded, so this wallet is safe, right?

**Interview question:** "The balance is ₹100. Two requests withdraw ₹80 and ₹30 at the same moment. What's the final balance?"

```ts
// Interview question: Node is single-threaded, so this wallet is safe, right? What's the final balance?

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// A pretend database with async reads and writes
const db = { balance: 100 };
async function read() { await sleep(5); return db.balance; }
async function write(v: number) { await sleep(5); db.balance = v; }

async function withdraw(amount: number, who: string) {
  const current = await read();             // both requests read 100 here
  if (current < amount) return `${who}: insufficient funds`;
  await write(current - amount);            // A writes 20, then B writes 70
  return `${who}: withdrew ${amount}`;
}

const results = await Promise.all([withdraw(80, 'request A'), withdraw(30, 'request B')]);
console.log(results.join(' | '));
console.log('paid out: 110 from a balance of 100. final balance:', db.balance, '← lost update');
```

<sub>Run it: `npx tsx node-concurrency-and-testing/examples/async-race-condition-lost-update.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
request A: withdrew 80 | request B: withdrew 30
paid out: 110 from a balance of 100. final balance: 70 ← lost update
```
</details>

**Why:** Node runs one piece of JavaScript at a time, but every `await` is a gap where another request runs. Both requests read ₹100 before either writes. A writes 20, then B writes 70 over it. ₹110 left a ₹100 wallet, and A's write is lost: a **lost update** race condition. Single-threaded protects you from two lines running *at once*; it doesn't protect a read-then-write that spans an `await`.

**Say it in the interview:**
> Async code can still race. Any read, await, then write on shared state can interleave with another request, so I make the check and the update one atomic step.

---

## 2. Fix it in one process with an async mutex

**Interview question:** "Fix the double withdrawal."

```ts
// Interview question: fix the double withdrawal inside one Node process.

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const db = { balance: 100 };
async function read() { await sleep(5); return db.balance; }
async function write(v: number) { await sleep(5); db.balance = v; }

// A minimal async mutex: each caller waits for the previous one to finish
class Mutex {
  private last: Promise<void> = Promise.resolve();
  async runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    const prev = this.last;
    let release!: () => void;
    this.last = new Promise<void>((r) => (release = r));
    await prev;
    try { return await fn(); } finally { release(); }
  }
}

const walletLock = new Mutex();
async function withdraw(amount: number, who: string) {
  return walletLock.runExclusive(async () => {
    const current = await read();
    if (current < amount) return `${who}: insufficient funds`;
    await write(current - amount);
    return `${who}: withdrew ${amount}`;
  });
}

const results = await Promise.all([withdraw(80, 'request A'), withdraw(30, 'request B')]);
console.log(results.join(' | '));
console.log('final balance:', db.balance);
console.log('note: this lock only works inside ONE process. Two servers need the database to decide (next example).');
```

<sub>Run it: `npx tsx node-concurrency-and-testing/examples/async-mutex-fix.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
request A: withdrew 80 | request B: insufficient funds
final balance: 20
note: this lock only works inside ONE process. Two servers need the database to decide (next example).
```
</details>

**Why:** The mutex chains each caller onto the previous caller's promise, so the read-check-write of B starts only after A's has finished. B now sees ₹20 and is refused. The `finally` releases the lock even when the function throws, so one failure can't freeze the wallet.

**Traps:**

- This only works inside **one** Node process. With PM2 cluster mode or three pods, each has its own mutex. Shared data needs the database (next question) or a distributed lock such as Redis.
- One global lock for every wallet serialises the whole app. Lock per key (per wallet ID).

**Say it in the interview:**
> Inside one process, an async mutex makes read-check-write exclusive. Across processes, I let the database decide with an atomic conditional update.

---

## 3. Fix it across servers with optimistic locking

**Interview question:** "Two API servers try to book the last seat. How does MongoDB decide who wins?"

```ts
// Interview question: two API servers book the last seat at the same time. How does MongoDB decide?
// This simulates findOneAndUpdate({ _id, version }, { $set, $inc: { version: 1 } }),
// which MongoDB applies atomically to one document.

type Seat = { _id: string; status: 'FREE' | 'BOOKED'; bookedBy?: string; version: number };
const seats = new Map<string, Seat>([['A1', { _id: 'A1', status: 'FREE', version: 0 }]]);

// atomic compare-and-set on one document, like MongoDB's single-document write
function findOneAndUpdate(filter: { _id: string; version: number }, set: Partial<Seat>): Seat | null {
  const doc = seats.get(filter._id);
  if (!doc || doc.version !== filter.version) return null; // someone changed it first
  const updated = { ...doc, ...set, version: doc.version + 1 };
  seats.set(doc._id, updated);
  return updated;
}

function book(seatId: string, user: string, versionSeen: number) {
  const res = findOneAndUpdate({ _id: seatId, version: versionSeen }, { status: 'BOOKED', bookedBy: user });
  return res ? `✓ ${user} booked ${seatId} (version now ${res.version})` : `✗ ${user}: seat changed, retry or show "taken"`;
}

// Both servers read the seat while it was FREE at version 0
const seenByServer1 = seats.get('A1')!.version;
const seenByServer2 = seats.get('A1')!.version;
console.log(book('A1', 'asha', seenByServer1));
console.log(book('A1', 'ravi', seenByServer2));
console.log('final:', JSON.stringify(seats.get('A1')));
```

<sub>Run it: `npx tsx node-concurrency-and-testing/examples/optimistic-locking-version-field.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ asha booked A1 (version now 1)
✗ ravi: seat changed, retry or show "taken"
final: {"_id":"A1","status":"BOOKED","version":1,"bookedBy":"asha"}
```
</details>

**Why:** Each document carries a `version`. A writer updates **only if the version is still the one it read**, and bumps it in the same write: `findOneAndUpdate({ _id, version }, { $set: {...}, $inc: { version: 1 } })`. MongoDB applies a single-document update atomically, so exactly one of the two matches; the other gets `null` and can retry or show "seat taken". No lock is held while the user thinks. (The example simulates the MongoDB call in memory so it runs without a database.)

**Traps:**

- Reading, checking in JavaScript, then calling `save()`. That's the race from question 1 again, just slower.
- For a simple status, the condition itself is the lock: `updateOne({ _id, status: 'FREE' }, { $set: { status: 'BOOKED' } })` and check `modifiedCount`.
- Mongoose has a built-in `optimisticConcurrency` schema option that does the version check for `save()`.

**Say it in the interview:**
> I add a version field and update with the version I read as part of the filter. One writer matches, the other gets nothing and retries. It's lock-free and works across any number of servers.

---

## 4. Idempotency keys: charge once, however often the client retries

**Interview question:** "The mobile app times out and retries 'pay ₹500' three times. How do you charge only once?"

```ts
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
```

<sub>Run it: `npx tsx node-concurrency-and-testing/examples/idempotency-key-retries.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
try 1: 201 charged ₹500, payment #1
retry: 201 charged ₹500, payment #1 (replayed, not charged again)
retry: 201 charged ₹500, payment #1 (replayed, not charged again)
new order: 201 charged ₹300, payment #2
total charges: [ '₹500', '₹300' ]
```
</details>

**Why:** The client sends the same `Idempotency-Key` header on every retry of one logical action. The server stores the first result under that key and replays it for every repeat. A new order gets a new key. In production the store is a unique index or Redis with an expiry, and "store key" and "charge" must be one atomic step, or two retries arriving together can both charge.

**Say it in the interview:**
> Retries are normal, so every write that moves money takes an idempotency key. The first request does the work and stores the result; repeats get the stored result.

---

## 5. "How would you test this?" Dependency injection with fakes

**Interview question:** "Write a unit test for the coupon service, including expiry, without a mocking library."

```ts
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
```

<sub>Run it: `npx tsx --test --test-reporter=spec node-concurrency-and-testing/examples/dependency-injection-node-test.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✔ applies 10% before expiry
✔ no discount after expiry, by moving the fake clock
✔ throws a typed error for an unknown code
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms (varies)
```
</details>

Timings vary on each run, so they're removed from the output above.

**Why:** Everything `CouponService` depends on, the repository and the clock, arrives through its constructor. A test passes tiny hand-written fakes, and "after expiry" is just a fake clock set to 1000, with no waiting and no date mocking. `NotFoundError` is a typed error, so the test (and the Express error handler) can check *which* failure happened. `node:test` is built into Node, so no framework is needed.

**Say it in the interview:**
> I inject dependencies, including the clock, so every class can be tested with fakes, and I throw typed errors so callers can tell failures apart.

---

## 6. From LLD to a real Express module: routes, services, repositories

**Interview question:** "Your design works in memory. Now put it behind an API. Where does each class go?"

```ts
// Interview question: turn your LLD into a real Express module. Where does each class go?

import express, { type Request, type Response, type NextFunction } from 'express';
import request from 'supertest';

// Domain: plain classes, no Express, no database
class ValidationError extends Error { status = 400; }
type Task = { id: number; title: string; done: boolean };

// Repository: the only layer that knows how data is stored (Mongoose in real life)
class InMemoryTaskRepo {
  private rows: Task[] = []; private seq = 0;
  create(title: string) { const t = { id: ++this.seq, title, done: false }; this.rows.push(t); return t; }
  all() { return this.rows; }
}

// Service: business rules
class TaskService {
  constructor(private repo: InMemoryTaskRepo) {}
  add(title: unknown) {
    if (typeof title !== 'string' || title.trim().length < 3) throw new ValidationError('title must be 3+ characters');
    return this.repo.create(title.trim());
  }
  list() { return this.repo.all(); }
}

// Controller + routes: thin, only HTTP in and out
function taskRouter(service: TaskService) {
  const r = express.Router();
  r.get('/', (_req, res) => { res.json(service.list()); });
  r.post('/', (req, res) => { res.status(201).json(service.add(req.body?.title)); });
  return r;
}

// Wiring (the composition root) and one error handler for every route
const app = express();
app.use(express.json());
app.use('/tasks', taskRouter(new TaskService(new InMemoryTaskRepo())));
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  res.status(err.status ?? 500).json({ error: err.message });
});

const a = await request(app).post('/tasks').send({ title: 'Write LLD notes' });
console.log('POST /tasks       →', a.status, JSON.stringify(a.body));
const b = await request(app).post('/tasks').send({ title: 'x' });
console.log('POST /tasks (bad) →', b.status, JSON.stringify(b.body));
const c = await request(app).get('/tasks');
console.log('GET /tasks        →', c.status, JSON.stringify(c.body));
```

<sub>Run it: `npx tsx node-concurrency-and-testing/examples/express-layers-routes-service-repository.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
POST /tasks       → 201 {"id":1,"title":"Write LLD notes","done":false}
POST /tasks (bad) → 400 {"error":"title must be 3+ characters"}
GET /tasks        → 200 [{"id":1,"title":"Write LLD notes","done":false}]
```
</details>

**Why:** Each layer has one job:

- **Routes and controllers:** HTTP in, HTTP out. No business rules.
- **Services:** the business rules from your LLD (`TaskService.add` validates the title).
- **Repositories:** the only code that knows how data is stored. Swap the in-memory repo for a Mongoose one and nothing above it changes.
- **Composition root:** one place that wires them together.
- **One error handler:** typed errors carry their status, so routes stay free of `try/catch`.

Express 5 forwards errors thrown in route handlers, including rejected promises from async handlers, to the error middleware. Supertest calls the app without opening a port, which is how the example runs.

**Say it in the interview:**
> I keep domain logic in services and plain classes, with routes and the database as thin edges. That way the LLD I drew is the code that runs, and each layer can be tested on its own.

---

[← Design patterns](../design-patterns/design-patterns-in-typescript-interview-questions.md) · [Back to all LLD interview questions](../README.md) · Next: [Machine coding problems →](../machine-coding-problems/machine-coding-interview-questions.md)
