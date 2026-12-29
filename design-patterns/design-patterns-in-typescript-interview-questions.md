# Design Patterns Interview Questions in TypeScript (with Node.js examples)

The 12 design patterns that low-level design and machine coding interviews ask about most, each in TypeScript and tied to a real MERN problem: Singleton (a database client), Factory (notifications), Builder (bookings), Adapter (payment gateways), Facade (checkout), Decorator and Proxy (logging and caching), Strategy (pricing), Observer (order events), State (order status), Command (undo and redo) and Chain of Responsibility (validation, like Express middleware).

Run any example from the repo root: `npx tsx design-patterns/examples/<file>.ts`.

[← Back to all LLD interview questions](../README.md)

## Contents

1. [Singleton in Node.js, and why tests hate it](#1-singleton-in-nodejs-and-why-tests-hate-it)
2. [Factory: who decides which class to build?](#2-factory-who-decides-which-class-to-build)
3. [Builder: many optional fields, valid before use](#3-builder-many-optional-fields-valid-before-use)
4. [Adapter: Razorpay and Stripe behind one interface](#4-adapter-razorpay-and-stripe-behind-one-interface)
5. [Facade: one call over four services](#5-facade-one-call-over-four-services)
6. [Decorator vs Proxy](#6-decorator-vs-proxy)
7. [Strategy: replace the if-else pricing chain](#7-strategy-replace-the-if-else-pricing-chain)
8. [Observer with Node's EventEmitter](#8-observer-with-nodes-eventemitter)
9. [State: make illegal order transitions impossible](#9-state-make-illegal-order-transitions-impossible)
10. [Command: undo and redo](#10-command-undo-and-redo)
11. [Chain of Responsibility: validation like Express middleware](#11-chain-of-responsibility-validation-like-express-middleware)
12. [Which pattern should I use? A cheat sheet](#12-which-pattern-should-i-use-a-cheat-sheet)

---

## 1. Singleton in Node.js, and why tests hate it

**Interview question:** "How do you make a Singleton in Node, and what's the problem with it?"

```ts
// Interview question: how do you make a Singleton in Node, and why might a test hate it?

class DbClient {
  static created = 0;
  readonly id: number;
  constructor(public url: string) { this.id = ++DbClient.created; }
}

// Classic Singleton: a static getInstance
class Db {
  private static instance: DbClient | undefined;
  static get(): DbClient {
    return (Db.instance ??= new DbClient('mongodb://prod'));
  }
}
const a = Db.get(), b = Db.get();
console.log('same instance?', a === b, '| clients created:', DbClient.created);

// The Node way: a module is evaluated once and then cached,
// so `export const db = new DbClient(...)` is already a singleton.
// Simulated here with a tiny module cache:
const cache = new Map<string, unknown>();
function requireOnce<T>(name: string, factory: () => T): T {
  if (!cache.has(name)) cache.set(name, factory());
  return cache.get(name) as T;
}
const m1 = requireOnce('db', () => new DbClient('mongodb://prod'));
const m2 = requireOnce('db', () => new DbClient('mongodb://prod'));
console.log('module cache gives the same object?', m1 === m2, '| clients created:', DbClient.created);

// The testing problem: hidden global state. A test can't swap in a fake.
class UserService {
  count() { return `using client #${Db.get().id} at ${Db.get().url}`; }
}
console.log('✗ service is stuck with:', new UserService().count());

// ✓ Keep one shared instance, but inject it
class UserServiceDI {
  constructor(private db: Pick<DbClient, 'id' | 'url'>) {}
  count() { return `using client #${this.db.id} at ${this.db.url}`; }
}
console.log('✓ test passes a fake:', new UserServiceDI({ id: 0, url: 'memory://' }).count());
```

<sub>Run it: `npx tsx design-patterns/examples/singleton-module-caching-node.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
same instance? true | clients created: 1
module cache gives the same object? true | clients created: 2
✗ service is stuck with: using client #1 at mongodb://prod
✓ test passes a fake: using client #0 at memory://
```
</details>

**Why:** `Db.get()` creates the client once and returns the same object after that. In real Node code you rarely need the class: a module is evaluated once and cached, so `export const db = new DbClient(url)` is already a singleton for every file that imports it. The problem is **hidden global state**: `UserService` reaches for `Db.get()` itself, so a test can't swap in a fake database. Keep one shared instance, but pass it in.

**Traps:**

- Module caching is per path and per process. Two copies of a package in `node_modules`, or two Node processes, give you two "singletons".
- Using Singleton for things that aren't truly shared, like a request's user. That leaks data between requests.

**Say it in the interview:**
> In Node a module export is already a singleton because modules are cached. I keep singletons for truly shared resources like a connection pool, and I still inject them so tests can use a fake.

---

## 2. Factory: who decides which class to build?

**Interview question:** "The request says `channel: 'sms'`. Where does the code decide which notifier class to create?"

```ts
// Interview question: the caller has a channel name from the request. Who decides which class to build?

interface Notifier { send(to: string, msg: string): string }
class EmailNotifier implements Notifier { send(to: string, m: string) { return `email to ${to}: ${m}`; } }
class SmsNotifier implements Notifier { send(to: string, m: string) { return `sms to ${to}: ${m}`; } }
class PushNotifier implements Notifier { send(to: string, m: string) { return `push to ${to}: ${m}`; } }

type Channel = 'email' | 'sms' | 'push';

// Simple Factory: one place knows the concrete classes
const registry: Record<Channel, () => Notifier> = {
  email: () => new EmailNotifier(),
  sms: () => new SmsNotifier(),
  push: () => new PushNotifier(),
};

function createNotifier(channel: string): Notifier {
  const make = registry[channel as Channel];
  if (!make) throw new Error(`Unknown channel: ${channel}`);
  return make();
}

// Callers only see the interface
for (const ch of ['email', 'sms', 'push']) {
  console.log(createNotifier(ch).send('u42', 'Your order shipped'));
}
try { createNotifier('pigeon'); } catch (e) { console.log('✗', (e as Error).message); }
```

<sub>Run it: `npx tsx design-patterns/examples/factory-pattern-notifications.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
email to u42: Your order shipped
sms to u42: Your order shipped
push to u42: Your order shipped
✗ Unknown channel: pigeon
```
</details>

**Why:** A **Simple Factory** puts the "which concrete class?" decision in one place. Callers ask for a channel and get back a `Notifier`; they never import `SmsNotifier`. Adding WhatsApp is one new class and one registry line. An unknown channel fails loudly with a clear error instead of `undefined is not a function` later.

**Say it in the interview:**
> A factory hides which class gets built. Callers depend on the interface, and the one place that knows the concrete classes is the only place that changes when a new type arrives.

---

## 3. Builder: many optional fields, valid before use

**Interview question:** "A booking has a show and seats (required) and a coupon, snacks and an email (optional). How do you construct it safely?"

```ts
// Interview question: a booking has 2 required parts and 4 optional ones. How do you build it safely?

class Booking {
  private constructor(
    readonly showId: string,
    readonly seats: string[],
    readonly coupon?: string,
    readonly snacks: string[] = [],
    readonly email?: string,
  ) {}

  static builder() { return new BookingBuilder(); }
  static _create(b: BookingBuilder) {
    return new Booking(b.showId!, b.seats, b.coupon, b.snacks, b.email);
  }
}

class BookingBuilder {
  showId?: string; seats: string[] = []; coupon?: string; snacks: string[] = []; email?: string;
  forShow(id: string) { this.showId = id; return this; }
  seat(s: string) { this.seats.push(s); return this; }
  withCoupon(c: string) { this.coupon = c; return this; }
  addSnack(s: string) { this.snacks.push(s); return this; }
  notify(email: string) { this.email = email; return this; }

  build(): Booking {
    const missing: string[] = [];
    if (!this.showId) missing.push('show');
    if (this.seats.length === 0) missing.push('at least one seat');
    if (this.seats.length > 10) missing.push('max 10 seats');
    if (missing.length) throw new Error(`Cannot build booking: ${missing.join(', ')}`);
    return Booking._create(this);
  }
}

const ok = Booking.builder().forShow('show-7').seat('A1').seat('A2').addSnack('popcorn').build();
console.log('✓', JSON.stringify(ok));

try { Booking.builder().addSnack('nachos').build(); }
catch (e) { console.log('✗', (e as Error).message); }
```

<sub>Run it: `npx tsx design-patterns/examples/builder-pattern-validation.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ {"showId":"show-7","seats":["A1","A2"],"snacks":["popcorn"]}
✗ Cannot build booking: show, at least one seat
```
</details>

**Why:** A constructor with six positional arguments (`new Booking('s7', ['A1'], undefined, [], undefined)`) is easy to get wrong; that's the **telescoping constructor** smell. The Builder sets one part per chained call, then `build()` checks the whole object at once and lists *everything* that's missing. The `Booking` constructor is private, so an invalid booking can't exist.

**Traps:**

- In TypeScript, a typed options object (`new Booking({ showId, seats })`) is often enough. Use a Builder when building happens step by step, or validation spans several fields.

**Say it in the interview:**
> I use a Builder when an object has many optional parts and must be valid before anyone uses it. Each call sets one part, and `build()` validates everything together.

---

## 4. Adapter: Razorpay and Stripe behind one interface

**Interview question:** "Two payment SDKs with different method names and units. How does checkout stay the same?"

```ts
// Interview question: Razorpay and Stripe have different APIs. How does checkout stay the same?

// Our own interface: amounts in rupees, one method
interface PaymentGateway { pay(orderId: string, rupees: number): { ok: boolean; ref: string } }

// Two third-party SDKs we can't change (simplified)
class RazorpaySdk {
  createOrder(opts: { amount: number; currency: 'INR'; receipt: string }) {
    return { id: `rzp_${opts.receipt}`, status: 'created', amount: opts.amount }; // paise
  }
}
class StripeSdk {
  paymentIntents = {
    create: (p: { amount: number; currency: string; metadata: { order: string } }) =>
      ({ id: `pi_${p.metadata.order}`, status: 'succeeded', amount: p.amount }), // cents-style units
  };
}

// Adapters translate our call into theirs
class RazorpayAdapter implements PaymentGateway {
  constructor(private sdk = new RazorpaySdk()) {}
  pay(orderId: string, rupees: number) {
    const r = this.sdk.createOrder({ amount: rupees * 100, currency: 'INR', receipt: orderId });
    return { ok: r.status === 'created', ref: `${r.id} (${r.amount} paise)` };
  }
}
class StripeAdapter implements PaymentGateway {
  constructor(private sdk = new StripeSdk()) {}
  pay(orderId: string, rupees: number) {
    const r = this.sdk.paymentIntents.create({ amount: rupees * 100, currency: 'inr', metadata: { order: orderId } });
    return { ok: r.status === 'succeeded', ref: r.id };
  }
}

// Checkout only knows PaymentGateway
function checkout(gateway: PaymentGateway, orderId: string, rupees: number) {
  const res = gateway.pay(orderId, rupees);
  return `${gateway.constructor.name}: ok=${res.ok} ref=${res.ref}`;
}
console.log(checkout(new RazorpayAdapter(), 'ord1', 499));
console.log(checkout(new StripeAdapter(), 'ord2', 499));
```

<sub>Run it: `npx tsx design-patterns/examples/adapter-pattern-payment-gateways.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
RazorpayAdapter: ok=true ref=rzp_ord1 (49900 paise)
StripeAdapter: ok=true ref=pi_ord2
```
</details>

**Why:** We define *our* interface (`pay(orderId, rupees)`) and write one adapter per vendor that translates into their shape: Razorpay's `createOrder` in paise, Stripe's `paymentIntents.create` with metadata. Checkout depends only on `PaymentGateway`, so switching vendors, or testing with a fake, changes nothing in checkout. The SDKs here are simplified stand-ins, not the real APIs.

**Say it in the interview:**
> I wrap each third-party SDK in an Adapter behind my own interface, so the rest of the code speaks one language and a vendor change touches one class.

---

## 5. Facade: one call over four services

**Interview question:** "Placing an order touches inventory, payments, shipping and email. What should the controller call?"

```ts
// Interview question: placing an order touches 4 services. What should the controller call?

class Inventory { reserve(sku: string) { console.log(`  inventory: reserved ${sku}`); return true; } release(sku: string) { console.log(`  inventory: released ${sku}`); } }
class Payments { charge(amount: number) { console.log(`  payments: charge ₹${amount}`); return amount < 5000; } }
class Shipping { schedule(sku: string) { console.log(`  shipping: pickup for ${sku}`); return 'AWB123'; } }
class Mailer { send(msg: string) { console.log(`  mailer: ${msg}`); } }

// The Facade: one simple method over a messy subsystem
class CheckoutFacade {
  constructor(private inv = new Inventory(), private pay = new Payments(), private ship = new Shipping(), private mail = new Mailer()) {}
  placeOrder(sku: string, amount: number): string {
    if (!this.inv.reserve(sku)) return 'out of stock';
    if (!this.pay.charge(amount)) { this.inv.release(sku); return 'payment failed'; }
    const awb = this.ship.schedule(sku);
    this.mail.send(`order for ${sku} confirmed, tracking ${awb}`);
    return `placed, tracking ${awb}`;
  }
}

const checkout = new CheckoutFacade();
console.log('order 1:'); console.log('→', checkout.placeOrder('SHOE-9', 2499));
console.log('order 2:'); console.log('→', checkout.placeOrder('TV-55', 54999));
```

<sub>Run it: `npx tsx design-patterns/examples/facade-pattern-checkout.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
order 1:
  inventory: reserved SHOE-9
  payments: charge ₹2499
  shipping: pickup for SHOE-9
  mailer: order for SHOE-9 confirmed, tracking AWB123
→ placed, tracking AWB123
order 2:
  inventory: reserved TV-55
  payments: charge ₹54999
  inventory: released TV-55
→ payment failed
```
</details>

**Why:** The Facade gives the controller one method, `placeOrder`, and hides the order of calls and the clean-up: when payment fails, it releases the stock it reserved. Adapter changes an interface to fit; Facade *simplifies* a whole subsystem.

**Say it in the interview:**
> A Facade gives callers one simple method over a complex subsystem and owns the order of steps and the clean-up. An Adapter makes one foreign interface fit mine.

---

## 6. Decorator vs Proxy

**Interview question:** "Both wrap an object and keep its interface. What's the difference?"

```ts
// Interview question: Decorator vs Proxy. Both wrap an object with the same interface. What's the difference?

interface ProductApi { getPrice(id: string): number }

class RealProductApi implements ProductApi {
  calls = 0;
  getPrice(id: string) { this.calls++; return id.length * 100; } // pretend this is a slow HTTP call
}

// Decorator: ADDS behaviour (logging) and always calls through
class LoggingDecorator implements ProductApi {
  constructor(private inner: ProductApi) {}
  getPrice(id: string) {
    const price = this.inner.getPrice(id);
    console.log(`  [log] getPrice(${id}) = ${price}`);
    return price;
  }
}

// Proxy: CONTROLS access (caching + a permission check), may not call through
class CachingProxy implements ProductApi {
  private cache = new Map<string, number>();
  constructor(private inner: ProductApi, private role: 'user' | 'banned') {}
  getPrice(id: string) {
    if (this.role === 'banned') throw new Error('access denied');
    if (!this.cache.has(id)) this.cache.set(id, this.inner.getPrice(id));
    return this.cache.get(id)!;
  }
}

const real = new RealProductApi();
const api: ProductApi = new CachingProxy(new LoggingDecorator(real), 'user');

console.log('first call:');  api.getPrice('shoe');
console.log('second call:'); api.getPrice('shoe');
console.log('real API calls:', real.calls);

try { new CachingProxy(real, 'banned').getPrice('shoe'); }
catch (e) { console.log('banned user:', (e as Error).message); }
```

<sub>Run it: `npx tsx design-patterns/examples/decorator-vs-proxy.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
first call:
  [log] getPrice(shoe) = 400
second call:
real API calls: 1
banned user: access denied
```
</details>

**Why:** The **Decorator** *adds* behaviour (a log line) and always calls through. The **Proxy** *controls access*: it checks permission and serves the second call from its cache, so the real API ran once. Because both keep the same interface, they stack. Express middleware is the Decorator idea applied to a request handler.

**Traps:**

- Calling any wrapper a "decorator". Ask what it's for: adding behaviour (Decorator) or deciding whether and when the real object is reached (Proxy).
- TypeScript's `@decorator` syntax is a language feature, not the same thing as the pattern.

**Say it in the interview:**
> Decorators add behaviour around an object; a Proxy controls access to it, for caching, lazy loading or permissions, with the same interface. Both can be stacked.

---

## 7. Strategy: replace the if-else pricing chain

**Interview question:** "Delivery fee depends on distance, surge and membership, and the rules change monthly. Where does that logic live?"

```ts
// Interview question: delivery fee depends on distance, surge and membership. Where does that logic live?

type Order = { km: number; surge: boolean; member: boolean };
type PricingStrategy = (o: Order) => number; // in TypeScript a strategy can be a plain function

const flat: PricingStrategy = () => 40;
const perKm: PricingStrategy = (o) => 20 + o.km * 8;
const surgeAware: PricingStrategy = (o) => perKm(o) * (o.surge ? 1.5 : 1);
const member: PricingStrategy = (o) => (o.member ? 0 : surgeAware(o));

class DeliveryFeeCalculator {
  constructor(private strategy: PricingStrategy) {}
  setStrategy(s: PricingStrategy) { this.strategy = s; } // swap at runtime
  fee(o: Order) { return Math.round(this.strategy(o)); }
}

const order: Order = { km: 5, surge: true, member: false };
const calc = new DeliveryFeeCalculator(flat);
const strategies: [string, PricingStrategy][] = [['flat', flat], ['perKm', perKm], ['surgeAware', surgeAware], ['member', member]];
for (const [name, s] of strategies) {
  calc.setStrategy(s);
  console.log(name.padEnd(10), '→ ₹' + calc.fee(order));
}
console.log('member order →  ₹' + calc.fee({ ...order, member: true }));
```

<sub>Run it: `npx tsx design-patterns/examples/strategy-pattern-pricing.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
flat       → ₹40
perKm      → ₹60
surgeAware → ₹90
member     → ₹90
member order →  ₹0
```
</details>

**Why:** Each rule is a **strategy** behind one signature, chosen at runtime. In TypeScript a strategy can simply be a function type; you don't need a class per rule. Strategies also compose: `member` reuses `surgeAware`, which reuses `perKm`.

**Say it in the interview:**
> I put each changing rule behind a Strategy, so a new pricing rule is a new function or class, not a new branch in tested code.

---

## 8. Observer with Node's EventEmitter

**Interview question:** "An order is placed and three things must react. In what order does this print?"

```ts
// Interview question: an order is placed and 3 things must react. In what order does this print?

import { EventEmitter } from 'node:events';

class OrderEvents extends EventEmitter {}
const events = new OrderEvents();

const sendEmail = (id: string) => console.log(`  email sent for ${id}`);
events.on('order:placed', sendEmail);
events.on('order:placed', (id: string) => console.log(`  stock reserved for ${id}`));
events.once('order:placed', (id: string) => console.log(`  first-order coupon for ${id} (once)`));

console.log('before emit');
events.emit('order:placed', 'ord-1');
console.log('after emit');

console.log('second order:');
events.emit('order:placed', 'ord-2');

events.off('order:placed', sendEmail); // unsubscribe, or listeners leak
console.log('listeners left:', events.listenerCount('order:placed'));

// A throwing listener stops the ones after it, and the error reaches the caller
events.on('order:placed', () => { throw new Error('analytics down'); });
events.on('order:placed', () => console.log('  never runs'));
try { events.emit('order:placed', 'ord-3'); }
catch (e) { console.log('emit threw:', (e as Error).message); }
```

<sub>Run it: `npx tsx design-patterns/examples/observer-eventemitter-order.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
before emit
  email sent for ord-1
  stock reserved for ord-1
  first-order coupon for ord-1 (once)
after emit
second order:
  email sent for ord-2
  stock reserved for ord-2
listeners left: 1
  stock reserved for ord-3
emit threw: analytics down
```
</details>

**Why:** `emit` is **synchronous**: every listener runs, in the order it was added, before `emit` returns, which is why "after emit" prints last. `once` removes itself after one call. `off` unsubscribes; forgetting it is a classic memory leak (Node warns past 10 listeners). And a listener that throws stops the listeners after it and throws out of `emit`, so one broken subscriber can break order placement.

**Traps:**

- Assuming events are async. They aren't, unless a listener schedules its own async work.
- Observer vs pub-sub: Observer subjects know their listeners directly. Pub-sub puts a broker or topic in between, so publishers and subscribers never know each other (see the [pub-sub queue](../machine-coding-problems/machine-coding-interview-questions.md#12-pub-sub-message-queue-with-offsets-and-dead-letters)).

**Say it in the interview:**
> I publish events so new reactions are new subscribers. In Node, EventEmitter calls listeners synchronously in order, so I keep each listener independent, catch its errors, and remove it when it's done.

---

## 9. State: make illegal order transitions impossible

**Interview question:** "An order can't ship before it's paid, and can't be cancelled once shipped. How do you enforce it?"

```ts
// Interview question: an order can't be shipped before it's paid. How do you make illegal moves impossible?

type Status = 'CREATED' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

// The transition table IS the design: anything not listed is illegal
const allowed: Record<Status, Status[]> = {
  CREATED: ['PAID', 'CANCELLED'],
  PAID: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

class Order {
  private history: Status[] = ['CREATED'];
  get status() { return this.history.at(-1)!; }

  moveTo(next: Status) {
    if (!allowed[this.status].includes(next)) {
      throw new Error(`Illegal transition ${this.status} → ${next}`);
    }
    this.history.push(next);
    return this;
  }
  trail() { return this.history.join(' → '); }
}

const o = new Order();
o.moveTo('PAID').moveTo('SHIPPED').moveTo('DELIVERED');
console.log('✓', o.trail());

for (const [start, attempt] of [[[], 'SHIPPED'], [['PAID', 'SHIPPED'], 'CANCELLED']] as [Status[], Status][]) {
  const x = new Order();
  start.forEach((s) => x.moveTo(s));
  try { x.moveTo(attempt); } catch (e) { console.log('✗', (e as Error).message); }
}
```

<sub>Run it: `npx tsx design-patterns/examples/state-pattern-order-status.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ CREATED → PAID → SHIPPED → DELIVERED
✗ Illegal transition CREATED → SHIPPED
✗ Illegal transition SHIPPED → CANCELLED
```
</details>

**Why:** A transition table lists the moves each status allows; anything not listed throws. The rules live in one place you can read, test and show the interviewer. For bigger machines (like the [vending machine](../machine-coding-problems/machine-coding-interview-questions.md#4-vending-machine-state-pattern)), each state becomes its own object with its own behaviour.

**Traps:**

- Scattering `if (order.status === 'PAID')` checks across services. Sooner or later one path forgets a check.
- In MongoDB, update the status with a condition, `updateOne({ _id, status: 'PAID' }, { $set: { status: 'SHIPPED' } })`, so two requests can't both move it.

**Say it in the interview:**
> I model the flow as explicit states with allowed transitions, so an illegal move throws instead of quietly corrupting data.

---

## 10. Command: undo and redo

**Interview question:** "Add undo and redo to a text editor. What does the document contain after each step?"

```ts
// Interview question: add undo and redo to a text editor. What does the document say at each step?

interface Command { execute(): void; undo(): void }

class Doc { text = ''; }

class Append implements Command {
  constructor(private doc: Doc, private s: string) {}
  execute() { this.doc.text += this.s; }
  undo() { this.doc.text = this.doc.text.slice(0, -this.s.length); }
}

class Editor {
  private done: Command[] = [];
  private undone: Command[] = [];
  constructor(readonly doc: Doc) {}
  run(c: Command) { c.execute(); this.done.push(c); this.undone = []; } // a new action clears redo
  undo() { const c = this.done.pop(); if (c) { c.undo(); this.undone.push(c); } }
  redo() { const c = this.undone.pop(); if (c) { c.execute(); this.done.push(c); } }
  show(step: string) { console.log(step.padEnd(16), JSON.stringify(this.doc.text)); }
}

const ed = new Editor(new Doc());
ed.run(new Append(ed.doc, 'Hello')); ed.show('append Hello');
ed.run(new Append(ed.doc, ' World')); ed.show('append World');
ed.undo(); ed.show('undo');
ed.redo(); ed.show('redo');
ed.undo(); ed.show('undo');
ed.run(new Append(ed.doc, '!')); ed.show('append !');
ed.redo(); ed.show('redo (nothing)');
```

<sub>Run it: `npx tsx design-patterns/examples/command-pattern-undo-redo.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
append Hello     "Hello"
append World     "Hello World"
undo             "Hello"
redo             "Hello World"
undo             "Hello"
append !         "Hello!"
redo (nothing)   "Hello!"
```
</details>

**Why:** Each action is an object that knows how to `execute` and `undo` itself. The editor keeps two stacks. Undo pops from `done` and pushes to `undone`; redo does the reverse. A **new** action clears the redo stack, which is why the last redo does nothing: that's how every editor behaves.

**Say it in the interview:**
> Commands turn actions into objects with execute and undo, so I can keep a history stack, undo, redo, queue or retry them.

---

## 11. Chain of Responsibility: validation like Express middleware

**Interview question:** "A signup goes through rate limiting, email and password checks. Each can stop it. How do you add a fifth check?"

```ts
// Interview question: a signup passes through 4 checks. Each can stop it. How do you add a 5th?

type Req = { email: string; password: string; ip: string };
type Handler = (req: Req, next: () => string) => string;

// Each handler either stops the request or calls next(), like Express middleware
const rateLimit: Handler = (r, next) => (r.ip === '6.6.6.6' ? '✗ 429 too many requests' : next());
const emailFormat: Handler = (r, next) => (/^[^@\s]+@[^@\s]+\.\w+$/.test(r.email) ? next() : '✗ 400 bad email');
const passwordRule: Handler = (r, next) => (r.password.length >= 8 ? next() : '✗ 400 password too short');
const createUser: Handler = (r) => `✓ 201 created ${r.email}`;

function chain(...handlers: Handler[]) {
  return (req: Req) => {
    const run = (i: number): string => handlers[i](req, () => run(i + 1));
    return run(0);
  };
}

const signup = chain(rateLimit, emailFormat, passwordRule, createUser);

console.log(signup({ email: 'asha@x.com', password: 'supersecret', ip: '1.1.1.1' }));
console.log(signup({ email: 'asha@x.com', password: 'short', ip: '1.1.1.1' }));
console.log(signup({ email: 'not-an-email', password: 'supersecret', ip: '1.1.1.1' }));
console.log(signup({ email: 'asha@x.com', password: 'supersecret', ip: '6.6.6.6' }));
```

<sub>Run it: `npx tsx design-patterns/examples/chain-of-responsibility-validation.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ 201 created asha@x.com
✗ 400 password too short
✗ 400 bad email
✗ 429 too many requests
```
</details>

**Why:** Each handler either answers (stops the chain) or calls `next()`. That's exactly how Express middleware works. Order matters: rate limiting runs first so a blocked IP never reaches the database. A fifth check is one new function added to the list.

**Say it in the interview:**
> A chain lets each handler handle a request or pass it on, so checks are independent and reorderable. Express middleware is this pattern.

---

## 12. Which pattern should I use? A cheat sheet

**Interview question:** "Why did you pick that pattern?"

| The requirement says... | Reach for | Example in this repo |
|---|---|---|
| "The rule changes often" (pricing, sorting, splitting) | Strategy | [Pricing](#7-strategy-replace-the-if-else-pricing-chain), [Splitwise](../machine-coding-problems/machine-coding-interview-questions.md#10-splitwise-split-strategies-and-simplify-debts) |
| "It moves through steps, and some moves are illegal" | State | [Order status](#9-state-make-illegal-order-transitions-impossible), [vending machine](../machine-coding-problems/machine-coding-interview-questions.md#4-vending-machine-state-pattern) |
| "When X happens, notify A, B and C" | Observer / pub-sub | [EventEmitter](#8-observer-with-nodes-eventemitter) |
| "Each step may stop the request" | Chain of Responsibility | [Validation](#11-chain-of-responsibility-validation-like-express-middleware), [ATM notes](../machine-coding-problems/machine-coding-interview-questions.md#11-atm-cash-dispenser-with-a-note-chain) |
| "Undo", "history", "queue this action" | Command | [Editor](#10-command-undo-and-redo) |
| "Create one of several types from input" | Factory | [Notifications](#2-factory-who-decides-which-class-to-build) |
| "Many optional parts, must be valid" | Builder | [Booking](#3-builder-many-optional-fields-valid-before-use) |
| "A third-party API doesn't match ours" | Adapter | [Payments](#4-adapter-razorpay-and-stripe-behind-one-interface) |
| "Add caching, logging or access checks without editing the class" | Proxy / Decorator | [Product API](#6-decorator-vs-proxy) |
| "Exactly one shared resource" | Singleton (injected) | [DB client](#1-singleton-in-nodejs-and-why-tests-hate-it) |

**Say it in the interview:**
> I pick a pattern only when it solves a change the requirements predict, and I say why in one line: "Split types change, so they're Strategies."

---

[← OOP and SOLID](../oop-and-solid/oop-and-solid-interview-questions.md) · [Back to all LLD interview questions](../README.md) · Next: [Node.js concurrency and testable classes →](../node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md)
