# OOP and SOLID Principles Interview Questions (TypeScript)

The object-oriented design questions that open most low-level design (LLD) interviews: interfaces vs abstract classes, composition over inheritance, all five SOLID principles with code that breaks and code that's fixed, and the TypeScript traps that catch JavaScript developers.

Every question works the same way:

1. **The question**, the way an interviewer asks it.
2. **Pause and predict.** Read the code and commit to an answer before you open the output.
3. **The real output**, copied from running the file with Node.js 22 and `tsx`.
4. **Why** it happens.
5. **Traps** that catch people in interviews.
6. **Say it in the interview:** a short answer you can say out loud.

Run any example from the repo root: `npx tsx oop-and-solid/examples/<file>.ts`.

[← Back to all LLD interview questions](../README.md)

## Contents

1. [What is low-level design, and how is it different from HLD and machine coding?](#1-what-is-low-level-design-and-how-is-it-different-from-hld-and-machine-coding)
2. [Interface vs abstract class in TypeScript](#2-interface-vs-abstract-class-in-typescript)
3. [Composition over inheritance](#3-composition-over-inheritance)
4. [Single Responsibility Principle (SRP)](#4-single-responsibility-principle-srp)
5. [Open/Closed Principle (OCP)](#5-openclosed-principle-ocp)
6. [Liskov Substitution Principle (LSP): is a square a rectangle?](#6-liskov-substitution-principle-lsp-is-a-square-a-rectangle)
7. [Interface Segregation Principle (ISP)](#7-interface-segregation-principle-isp)
8. [Dependency Inversion Principle (DIP)](#8-dependency-inversion-principle-dip)
9. [The `this` trap when a class method becomes an Express route](#9-the-this-trap-when-a-class-method-becomes-an-express-route)
10. [TypeScript `private` vs JavaScript `#private`](#10-typescript-private-vs-javascript-private)
11. [DRY, KISS and YAGNI in a timed round](#11-dry-kiss-and-yagni-in-a-timed-round)

---

## 1. What is low-level design, and how is it different from HLD and machine coding?

**Interview question:** "Is the machine coding round the same as LLD? And where does system design fit?"

| | High-level design (HLD, system design) | Low-level design (LLD) | Machine coding round |
|---|---|---|---|
| **You design** | Services, databases, queues, caches, how they scale | Classes, interfaces, relationships, patterns inside one service | A small working app, end to end |
| **Output** | Boxes and arrows | Class diagram plus code for the core flow | Runnable code, often with a demo |
| **Time** | 45 to 60 minutes | 45 to 60 minutes | 60 to 120 minutes |
| **Typical prompt** | "Design WhatsApp" | "Design a parking lot" | "Build Splitwise in 90 minutes, in memory" |
| **What's graded** | Trade-offs, scale, failure handling | Clean responsibilities, extensibility, correct patterns | Working code, structure, readability, edge cases |

**Why it matters:** Many product companies add one of the two after the DSA round; Flipkart, PhonePe, Razorpay and CRED are among the most searched for their machine coding rounds. The machine coding round is LLD under a clock: same skills, but the code has to run.

**Traps:**

- Drawing a microservices diagram when the interviewer asked for classes. Ask early: "Do you want classes, or services?"
- Writing every class before any of them runs. In a machine coding round, a working core flow beats a perfect diagram.

**Say it in the interview:**
> HLD decides which services and databases exist and how they scale. LLD decides which classes exist inside one service and how they work together. A machine coding round is LLD with a clock and a compiler: the design has to run.

---

## 2. Interface vs abstract class in TypeScript

**Interview question:** "Should `PaymentMethod` be an interface or an abstract class? What's left of each one at runtime?"

```ts
// Interview question: interface or abstract class for PaymentMethod?
// What does this print, and what is left of each one at runtime?

interface Refundable {
  refund(amount: number): string;
}

abstract class PaymentMethod {
  constructor(protected readonly ownerId: string) {}

  // shared behaviour lives in the abstract class
  receipt(amount: number): string {
    return `${this.label()} charged ${amount} for ${this.ownerId}`;
  }

  // every subclass must provide this
  protected abstract label(): string;
}

class Card extends PaymentMethod implements Refundable {
  protected label() { return 'Card'; }
  refund(amount: number) { return `Card refunded ${amount}`; }
}

class Upi extends PaymentMethod {
  protected label() { return 'UPI'; }
}

const methods: PaymentMethod[] = [new Card('u1'), new Upi('u2')];
for (const m of methods) console.log(m.receipt(500));

// A type guard is how you check an interface at runtime
const isRefundable = (x: unknown): x is Refundable =>
  typeof (x as Refundable).refund === 'function';

for (const m of methods) console.log(m.constructor.name, 'refundable?', isRefundable(m));

console.log('typeof PaymentMethod:', typeof PaymentMethod); // the class still exists in JS
// console.log(typeof Refundable); // ✗ compile error: interfaces are erased
```

<sub>Run it: `npx tsx oop-and-solid/examples/interface-vs-abstract-class.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
Card charged 500 for u1
UPI charged 500 for u2
Card refundable? true
Upi refundable? false
typeof PaymentMethod: function
```
</details>

**Why:** An **abstract class** can hold shared code (`receipt`) and force subclasses to fill in the rest (`label`). It's a real JavaScript class, so it exists at runtime: `typeof PaymentMethod` is `"function"` and `instanceof` works. An **interface** is only a compile-time contract. TypeScript erases it, so you can't write `instanceof Refundable`; you check the shape with a type guard instead. A class can implement many interfaces but extend only one class.

**Traps:**

- Saying "interfaces are faster". Neither has runtime cost worth mentioning; the difference is shared code vs pure contract.
- Using an abstract class when there's no shared behaviour. That spends your only `extends` for nothing.
- Forgetting `protected abstract`: the method still has to be implemented, but callers outside the hierarchy can't call it.

**Say it in the interview:**
> I use an interface for a contract, like "anything refundable", and an abstract class when subclasses share real behaviour. Interfaces disappear at runtime, so I check them with a type guard; abstract classes stay, so `instanceof` works.

---

## 3. Composition over inheritance

**Interview question:** "Your `Bird` class has `fly()`. Now add a rubber duck. What breaks?"

```ts
// Interview question: "Now add a duck that can't fly." Inheritance or composition?

// ✗ Inheritance: every Bird can fly, so the new type breaks the contract
class Bird {
  fly() { return 'flap flap'; }
}
class RubberDuck extends Bird {
  override fly(): string { throw new Error('RubberDuck cannot fly'); }
}

try {
  const birds: Bird[] = [new Bird(), new RubberDuck()];
  for (const b of birds) console.log(b.constructor.name, '→', b.fly());
} catch (e) {
  console.log('✗', (e as Error).message);
}

// ✓ Composition: a bird HAS a way of flying, swapped in from outside
interface FlyBehaviour { fly(): string }
const wings: FlyBehaviour = { fly: () => 'flap flap' };
const noFlight: FlyBehaviour = { fly: () => 'stays on the water' };
const jetpack: FlyBehaviour = { fly: () => 'whoosh' };

class Duck {
  constructor(public name: string, private flight: FlyBehaviour) {}
  fly() { return `${this.name}: ${this.flight.fly()}`; }
  setFlight(f: FlyBehaviour) { this.flight = f; } // change behaviour at runtime
}

const ducks = [new Duck('Mallard', wings), new Duck('Rubber duck', noFlight)];
for (const d of ducks) console.log('✓', d.fly());

ducks[1].setFlight(jetpack);
console.log('✓', ducks[1].fly());
```

<sub>Run it: `npx tsx oop-and-solid/examples/composition-over-inheritance.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
Bird → flap flap
✗ RubberDuck cannot fly
✓ Mallard: flap flap
✓ Rubber duck: stays on the water
✓ Rubber duck: whoosh
```
</details>

**Why:** Inheritance says *is-a*: every `Bird` can fly, so `RubberDuck` breaks the contract and blows up the loop for every caller. Composition says *has-a*: a `Duck` has a `FlyBehaviour`, passed in from outside. New behaviour is a new small object, and you can even swap it at runtime (`setFlight`). This is also the Strategy pattern in disguise.

**Traps:**

- Fixing it with `if (bird instanceof RubberDuck)` in the caller. Now every new type edits old code.
- Deep trees like `Vehicle → Car → ElectricCar → SelfDrivingElectricCar`. One change in the base class ripples into all of them (the **fragile base class** problem).

**Say it in the interview:**
> I default to composition: an object has parts I can swap, instead of inheriting behaviour it might not want. I only inherit when the child truly is the parent and keeps all of its promises.

---

## 4. Single Responsibility Principle (SRP)

**Interview question:** "How many reasons does this `Invoice` class have to change?"

```ts
// Interview question: how many reasons does this class have to change?

// ✗ One class: pricing rules, formatting AND saving
class InvoiceGod {
  constructor(private items: { name: string; price: number; qty: number }[]) {}
  total() { return this.items.reduce((s, i) => s + i.price * i.qty, 0) * 1.18; } // tax rule
  print() { return `TOTAL: ₹${this.total().toFixed(2)}`; }                     // format
  save() { return `INSERT INTO invoices VALUES (${this.total()})`; }            // storage
}
console.log('✗', new InvoiceGod([{ name: 'pen', price: 10, qty: 3 }]).print());

// ✓ One reason to change each
type Item = { name: string; price: number; qty: number };

class InvoiceCalculator {
  constructor(private taxRate: number) {}
  total(items: Item[]) {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    return subtotal * (1 + this.taxRate);
  }
}
class InvoicePrinter {
  print(total: number) { return `TOTAL: ₹${total.toFixed(2)}`; }
}
class InvoiceRepository {
  saved: number[] = [];
  save(total: number) { this.saved.push(total); return this.saved.length; }
}

const items: Item[] = [{ name: 'pen', price: 10, qty: 3 }, { name: 'book', price: 120, qty: 1 }];
const total = new InvoiceCalculator(0.18).total(items);
console.log('✓', new InvoicePrinter().print(total));
console.log('✓ saved invoice #', new InvoiceRepository().save(total));
```

<sub>Run it: `npx tsx oop-and-solid/examples/single-responsibility-principle.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✗ TOTAL: ₹35.40
✓ TOTAL: ₹177.00
✓ saved invoice # 1
```
</details>

**Why:** The first class changes when the tax rule changes, when the print format changes, and when the database changes: three reasons, three teams editing one file. Split by reason to change and each class is small, testable on its own, and safe to edit. Notice the tax rate is now a constructor argument, so a test can pass `0`.

**Traps:**

- Reading SRP as "one method per class". It's one *reason to change*, one owner.
- Splitting so far that a simple feature needs ten files. In a timed round, split where requirements will change.

**Say it in the interview:**
> A class should have one reason to change. I split pricing, formatting and storage because different people change them for different reasons.

---

## 5. Open/Closed Principle (OCP)

**Interview question:** "Marketing adds a new discount every month. How do you add one without editing tested code?"

```ts
// Interview question: the business adds a new discount every month.
// How do you add one without editing tested code?

// ✗ Every new rule edits this function
function discountIfElse(type: string, amount: number): number {
  if (type === 'festive') return amount * 0.8;
  if (type === 'student') return amount * 0.9;
  // a new 'first-order' rule means opening this function again
  return amount;
}
console.log('✗ if-else:', discountIfElse('student', 1000));

// ✓ Open for extension, closed for modification
interface DiscountRule {
  readonly code: string;
  apply(amount: number): number;
}
const festive: DiscountRule = { code: 'festive', apply: (a) => a * 0.8 };
const student: DiscountRule = { code: 'student', apply: (a) => a * 0.9 };

class Checkout {
  private rules = new Map<string, DiscountRule>();
  register(rule: DiscountRule) { this.rules.set(rule.code, rule); return this; }
  price(code: string, amount: number) {
    return this.rules.get(code)?.apply(amount) ?? amount;
  }
}

const checkout = new Checkout().register(festive).register(student);
console.log('✓ student:', checkout.price('student', 1000));

// New rule: a new object. Checkout is untouched.
checkout.register({ code: 'first-order', apply: (a) => Math.max(0, a - 150) });
console.log('✓ first-order:', checkout.price('first-order', 1000));
console.log('✓ unknown code:', checkout.price('nope', 1000));
```

<sub>Run it: `npx tsx oop-and-solid/examples/open-closed-principle-strategy.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✗ if-else: 900
✓ student: 900
✓ first-order: 850
✓ unknown code: 1000
```
</details>

**Why:** The `if` chain must be opened and re-tested for every new rule. With a `DiscountRule` interface and a registry, a new rule is a new object; `Checkout` is closed for modification but open for extension. An unknown code falls back to the full price instead of crashing.

**Traps:**

- Thinking OCP means "never edit a file". It means the *core flow* shouldn't change for an expected kind of change.
- Making everything pluggable "just in case". Only extend where the requirements say change is coming.

**Say it in the interview:**
> New behaviour should be new code, not edits to tested code. I put each changing rule behind an interface and register implementations, so adding a discount is adding a class.

---

## 6. Liskov Substitution Principle (LSP): is a square a rectangle?

**Interview question:** "Is a `Square` a `Rectangle`? What does `stretch` return for each?"

```ts
// Interview question: is a Square a Rectangle? What does this print?

class Rectangle {
  constructor(protected w: number, protected h: number) {}
  setWidth(w: number) { this.w = w; }
  setHeight(h: number) { this.h = h; }
  area() { return this.w * this.h; }
}

class Square extends Rectangle {
  constructor(side: number) { super(side, side); }
  override setWidth(w: number) { this.w = w; this.h = w; }
  override setHeight(h: number) { this.w = h; this.h = h; }
}

// Code written for Rectangle, with a fair expectation
function stretch(r: Rectangle) {
  r.setWidth(5);
  r.setHeight(4);
  return r.area(); // a caller expects 5 x 4 = 20
}

console.log('Rectangle:', stretch(new Rectangle(1, 1)));
console.log('Square:   ', stretch(new Square(1)), '← surprise');

// ✓ Fix: don't promise what a subtype can't keep. Share only a read-only contract.
interface Shape { area(): number }
class Rect implements Shape { constructor(readonly w: number, readonly h: number) {} area() { return this.w * this.h; } }
class Sq implements Shape { constructor(readonly side: number) {} area() { return this.side ** 2; } }

const shapes: Shape[] = [new Rect(5, 4), new Sq(4)];
console.log('✓ areas:', shapes.map((s) => s.area()).join(', '));
```

<sub>Run it: `npx tsx oop-and-solid/examples/liskov-substitution-principle.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
Rectangle: 20
Square:    16 ← surprise
✓ areas: 20, 16
```
</details>

**Why:** `stretch` was written for rectangles: set width 5, height 4, expect 20. `Square` keeps its sides equal, so setting the height also changes the width, and the caller gets 16. Mathematically a square is a rectangle; behaviourally it can't keep the rectangle's promise that width and height change independently. LSP says a subtype must be usable anywhere its parent is, with no surprises. The fix shares only what both can promise: a read-only `area()`.

**Traps:**

- Subclasses that throw "not supported" for a parent method (like the rubber duck in question 3). That's an LSP violation too.
- Subclasses that accept *less* input or return *more* surprising output than the parent.

**Say it in the interview:**
> A subtype must keep every promise of its parent, so callers can swap it in without checking which one they got. If a subclass needs to override a method just to break its rule, it shouldn't inherit.

---

## 7. Interface Segregation Principle (ISP)

**Interview question:** "The report service only reads users. Why is implementing `UserRepoFat` a problem?"

```ts
// Interview question: why is this interface a problem for the read-only report service?

// ✗ One fat interface forces every class to implement everything
interface UserRepoFat {
  findById(id: string): { id: string } | undefined;
  save(u: { id: string }): void;
  delete(id: string): void;
  exportCsv(): string;
}
class ReportServiceFat implements UserRepoFat {
  findById(id: string) { return { id }; }
  save(): void { throw new Error('not supported'); }   // forced, and a trap
  delete(): void { throw new Error('not supported'); } // forced, and a trap
  exportCsv() { return 'id\nu1'; }
}
try { new ReportServiceFat().delete(); } catch (e) { console.log('✗', (e as Error).message); }

// ✓ Small interfaces, combined only where needed
interface Reader { findById(id: string): { id: string } | undefined }
interface Writer { save(u: { id: string }): void; delete(id: string): void }
interface Exporter { exportCsv(): string }

class MemoryUserRepo implements Reader, Writer {
  private rows = new Map<string, { id: string }>();
  findById(id: string) { return this.rows.get(id); }
  save(u: { id: string }) { this.rows.set(u.id, u); }
  delete(id: string) { this.rows.delete(id); }
}
class CsvReport implements Exporter {
  constructor(private users: Reader) {} // depends only on what it uses
  exportCsv() { return `id\n${this.users.findById('u1')?.id ?? '-'}`; }
}

const repo = new MemoryUserRepo();
repo.save({ id: 'u1' });
console.log('✓', JSON.stringify(new CsvReport(repo).exportCsv()));
```

<sub>Run it: `npx tsx oop-and-solid/examples/interface-segregation-principle.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✗ not supported
✓ "id\nu1"
```
</details>

**Why:** A fat interface forces `ReportServiceFat` to write `save` and `delete` methods it doesn't support, and they become traps that throw at runtime. Small interfaces (`Reader`, `Writer`, `Exporter`) let each class depend on exactly what it uses. `CsvReport` now takes a `Reader`, so it can't delete anything even by mistake, and a test only has to fake one method.

**Say it in the interview:**
> No class should depend on methods it doesn't use. I keep interfaces small and role-based, like Reader and Writer, and combine them only where a class needs both.

---

## 8. Dependency Inversion Principle (DIP)

**Interview question:** "How would you unit test `OrderService` without sending real emails?"

```ts
// Interview question: how would you unit test OrderService without sending real emails?

// ✗ High-level code creates its own low-level dependency
class SmtpMailer { send(to: string, body: string) { return `SMTP → ${to}: ${body}`; } }
class OrderServiceTight {
  private mailer = new SmtpMailer(); // hard-wired: a test would send a real email
  place(email: string) { return this.mailer.send(email, 'Order placed'); }
}
console.log('✗', new OrderServiceTight().place('a@x.com'));

// ✓ Both depend on an abstraction; the concrete piece is injected
interface Notifier { send(to: string, body: string): string }

class OrderService {
  constructor(private notifier: Notifier) {}
  place(email: string) { return this.notifier.send(email, 'Order placed'); }
}

// production wiring
const prod = new OrderService(new SmtpMailer());
console.log('✓ prod:', prod.place('a@x.com'));

// test wiring: a fake that records calls
class FakeNotifier implements Notifier {
  sent: string[] = [];
  send(to: string, body: string) { this.sent.push(`${to}|${body}`); return 'fake'; }
}
const fake = new FakeNotifier();
new OrderService(fake).place('test@x.com');
console.log('✓ test saw:', fake.sent);
```

<sub>Run it: `npx tsx oop-and-solid/examples/dependency-inversion-principle.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✗ SMTP → a@x.com: Order placed
✓ prod: SMTP → a@x.com: Order placed
✓ test saw: [ 'test@x.com|Order placed' ]
```
</details>

**Why:** In the tight version, `OrderService` creates `SmtpMailer` itself, so every test sends a real email. With DIP, both the service and the mailer depend on a `Notifier` interface, and the concrete one is passed in through the constructor (**constructor injection**). Production passes `SmtpMailer`; a test passes a fake that records calls. No framework is needed: a constructor parameter is dependency injection.

**Traps:**

- Confusing dependency *inversion* (depend on abstractions) with dependency *injection* (passing them in). Injection is the usual way to get inversion.
- Reaching for a DI container in a 90-minute round. A constructor and one wiring function are enough.

**Say it in the interview:**
> High-level code depends on interfaces, not concrete classes, and gets the concrete ones injected through the constructor. That's what lets me test every class with fakes.

---

## 9. The `this` trap when a class method becomes an Express route

**Interview question:** "This controller works in a unit test but crashes as an Express route. Why?"

```ts
// Interview question: this controller works in a unit test but crashes as an Express route. Why?

class UserController {
  private greeting = 'Hello';
  getUser(req: { id: string }) {
    return `${this.greeting}, user ${req.id}`;
  }
  // ✓ an arrow function property keeps `this` bound to the instance
  getUserArrow = (req: { id: string }) => `${this.greeting}, user ${req.id}`;
}

const ctrl = new UserController();

// A tiny stand-in for Express: it stores the function and calls it later, on its own
type Handler = (req: { id: string }) => string;
let route: Handler;
const get = (_path: string, handler: Handler) => { route = handler; };
const dispatch = (req: { id: string }) => route(req); // called as a plain function, like Express does

console.log('direct call:', ctrl.getUser({ id: '42' }));

get('/users/:id', ctrl.getUser);                     // ✗ passes the method, loses `this`
try { console.log(dispatch({ id: '42' })); }
catch (e) { console.log('✗ as a route:', (e as Error).constructor.name, '-', (e as Error).message); }

get('/users/:id', ctrl.getUser.bind(ctrl));          // ✓ fix 1: bind
console.log('✓ bind:', dispatch({ id: '42' }));

get('/users/:id', (req) => ctrl.getUser(req));       // ✓ fix 2: wrap in an arrow
console.log('✓ wrapper:', dispatch({ id: '42' }));

get('/users/:id', ctrl.getUserArrow);                // ✓ fix 3: arrow property
console.log('✓ arrow property:', dispatch({ id: '42' }));
```

<sub>Run it: `npx tsx oop-and-solid/examples/this-binding-express-controller.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
direct call: Hello, user 42
✗ as a route: TypeError - Cannot read properties of undefined (reading 'greeting')
✓ bind: Hello, user 42
✓ wrapper: Hello, user 42
✓ arrow property: Hello, user 42
```
</details>

**Why:** `this` is set by how a function is *called*, not where it's defined. `ctrl.getUser(...)` is a method call, so `this` is `ctrl`. But `app.get(path, ctrl.getUser)` hands Express the bare function, and Express later calls it as `handler(req, res)`, so `this` is `undefined` (class bodies are always strict mode). Three fixes: `bind`, wrap it in an arrow, or define the method as an arrow-function property.

**Traps:**

- Arrow properties live on each instance, not the prototype, so they can't be overridden with `super.method()`. Fine for controllers; think twice for base classes.
- The same bug hits `setTimeout(obj.method, 0)`, `array.map(obj.method)` and event listeners.

**Say it in the interview:**
> Passing `ctrl.getUser` to Express passes the function without its object, so `this` is undefined when Express calls it. I bind it, wrap it in an arrow, or define controller methods as arrow properties.

---

## 10. TypeScript `private` vs JavaScript `#private`

**Interview question:** "Your class has a `private balance`. Can outside code read it?"

```ts
// Interview question: TypeScript `private` vs JavaScript `#private`. What can outside code see?

class Wallet {
  private balanceTs = 100; // checked by the TypeScript compiler only
  #balanceJs = 100;        // enforced by the JavaScript runtime
  get js() { return this.#balanceJs; }
}

const w = new Wallet();
// w.balanceTs;            // ✗ compile error: Property 'balanceTs' is private
console.log('bracket access to TS private:', (w as any)['balanceTs']);
console.log('Object.keys:', Object.keys(w));
console.log('JSON:', JSON.stringify(w));
console.log('#private via getter:', w.js);
console.log("'#balanceJs' in keys?", Object.keys(w).includes('#balanceJs'));
```

<sub>Run it: `npx tsx oop-and-solid/examples/private-vs-hash-private-fields.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
bracket access to TS private: 100
Object.keys: [ 'balanceTs' ]
JSON: {"balanceTs":100}
#private via getter: 100
'#balanceJs' in keys? false
```
</details>

**Why:** TypeScript's `private` is a compile-time check. After compiling it's an ordinary property: bracket access, `Object.keys` and `JSON.stringify` all see it. JavaScript's `#private` is enforced by the runtime: it isn't a key, isn't serialised, and code outside the class body can't touch it.

**Say it in the interview:**
> `private` stops other TypeScript code at compile time; `#private` is real runtime privacy. For anything sensitive, or a library other JavaScript will use, I use `#`.

---

## 11. DRY, KISS and YAGNI in a timed round

**Interview question:** "You have 45 minutes. How much do you build?"

- **DRY (Don't Repeat Yourself):** one source of truth for each rule. If the late-fee rule is copied into three methods, the next change fixes one and misses two.
- **KISS (Keep It Simple):** the simplest design that meets the requirements you were given. A `Map` is often the right "database" in an LLD round.
- **YAGNI (You Aren't Gonna Need It):** don't build plugin systems for changes nobody asked about. Mention the extension point out loud instead: "if we add more vehicle types, this becomes a factory."

**Traps:**

- Using a pattern to show you know it. Interviewers mark that down; they want a reason tied to the requirements.
- DRY taken too far: merging two things that only *look* alike today makes both harder to change tomorrow.

**Say it in the interview:**
> I build what the requirements need, keep one source of truth for each rule, and name the extension points out loud instead of building them all.

---

[← Back to all LLD interview questions](../README.md) · Next: [Design patterns in TypeScript →](../design-patterns/design-patterns-in-typescript-interview-questions.md)
