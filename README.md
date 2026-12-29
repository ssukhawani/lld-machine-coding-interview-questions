# Low-Level Design (LLD) and Machine Coding Interview Questions in TypeScript (2027)

**43 low-level design and machine coding interview questions with detailed answers and runnable TypeScript code**: OOP and SOLID principles, 12 design patterns, Node.js concurrency and testable classes, and 13 classic problems including LRU cache, elevator system, parking lot, rate limiter, BookMyShow, Splitwise, vending machine and Snake and Ladder.

Almost every LLD resource is in Java or C++. This one is for **JavaScript, TypeScript and MERN developers**: every class, pattern and problem is TypeScript you can run with one command, with examples from Node.js, Express and MongoDB.

Every question is answered the way a strong candidate answers it in an LLD or machine coding round:

- 🎯 **The real interview question**, often "what breaks when the requirement changes?"
- ⏸️ **Pause and predict**: commit to an answer before you open the output.
- ✅ **The real output**, copied from running the code with Node.js 22 (all 39 examples in this repo were run and type-checked; nothing is made up).
- 🧠 **Why** the design works, or breaks.
- ⚠️ **Traps** that catch people in interviews, and the follow-ups you'll get.
- 🗣️ **Say it in the interview**: a one-line answer you can say out loud.

> 🎬 **Coming soon on Udemy: Low-Level Design & Machine Coding for MERN Developers**, 31 animated lessons that build each of these designs live, with a class diagram that grows beside the code. ⭐ Star or watch this repo to hear when it launches.

⭐ Star the repo if it helps, and open an issue with an LLD question you were asked in a real interview.

## Topics

| Topic | Questions | What's covered |
|---|---|---|
| [OOP and SOLID principles interview questions](oop-and-solid/oop-and-solid-interview-questions.md) | 11 | LLD vs HLD vs machine coding, interface vs abstract class, composition over inheritance, SRP, OCP, LSP, ISP, DIP, the `this` trap in Express controllers, `private` vs `#private`, DRY / KISS / YAGNI |
| [Design patterns in TypeScript interview questions](design-patterns/design-patterns-in-typescript-interview-questions.md) | 12 | Singleton, Factory, Builder, Adapter, Facade, Decorator vs Proxy, Strategy, Observer (EventEmitter), State, Command, Chain of Responsibility, and a "which pattern?" cheat sheet |
| [Node.js concurrency and testable classes](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md) | 6 | Async race conditions, async mutex, optimistic locking in MongoDB, idempotency keys, dependency injection with `node:test`, routes → services → repositories in Express |
| [Machine coding problems](machine-coding-problems/machine-coding-interview-questions.md) | 14 | LRU cache (and TTL), logger, vending machine, elevator, Snake and Ladder, parking lot, rate limiter, BookMyShow, Splitwise, ATM, pub-sub queue, library system, and a 90-minute machine coding plan |

## How to use this repo

1. **Read a question and stop at "Pause and predict".** Sketch your classes, or say your answer out loud, before you open the output.
2. **Open the output and read the "Why".** If your design differed, ask which requirement it would break.
3. **Run the code and change it.** Add a new vehicle type, a new split, a new state, and see how many files you have to touch. That count is what interviewers are really testing.
4. **Practise the "Say it in the interview" line** until you can say it in 20 seconds.
5. **For machine coding practice:** pick one problem, set a 90-minute timer, build it from a blank file, then compare with the solution here.

## Run the examples

You need Node.js 22 or newer.

```bash
git clone https://github.com/ssukhawani/lld-machine-coding-interview-questions.git
cd lld-machine-coding-interview-questions
npm install

npx tsx machine-coding-problems/examples/lru-cache-map-doubly-linked-list.ts   # any example
npx tsx --test node-concurrency-and-testing/examples/dependency-injection-node-test.ts   # the unit test example
npm run typecheck                                                               # type-check every file
```

No database or API keys are needed. MongoDB calls are simulated in memory, and the Express example uses Supertest, so no port is opened.

## All questions

### [OOP and SOLID](oop-and-solid/oop-and-solid-interview-questions.md)

1. [What is low-level design, and how is it different from HLD and machine coding?](oop-and-solid/oop-and-solid-interview-questions.md#1-what-is-low-level-design-and-how-is-it-different-from-hld-and-machine-coding)
2. [Interface vs abstract class in TypeScript](oop-and-solid/oop-and-solid-interview-questions.md#2-interface-vs-abstract-class-in-typescript)
3. [Composition over inheritance](oop-and-solid/oop-and-solid-interview-questions.md#3-composition-over-inheritance)
4. [Single Responsibility Principle (SRP)](oop-and-solid/oop-and-solid-interview-questions.md#4-single-responsibility-principle-srp)
5. [Open/Closed Principle (OCP)](oop-and-solid/oop-and-solid-interview-questions.md#5-openclosed-principle-ocp)
6. [Liskov Substitution Principle (LSP): is a square a rectangle?](oop-and-solid/oop-and-solid-interview-questions.md#6-liskov-substitution-principle-lsp-is-a-square-a-rectangle)
7. [Interface Segregation Principle (ISP)](oop-and-solid/oop-and-solid-interview-questions.md#7-interface-segregation-principle-isp)
8. [Dependency Inversion Principle (DIP)](oop-and-solid/oop-and-solid-interview-questions.md#8-dependency-inversion-principle-dip)
9. [The `this` trap when a class method becomes an Express route](oop-and-solid/oop-and-solid-interview-questions.md#9-the-this-trap-when-a-class-method-becomes-an-express-route)
10. [TypeScript `private` vs JavaScript `#private`](oop-and-solid/oop-and-solid-interview-questions.md#10-typescript-private-vs-javascript-private)
11. [DRY, KISS and YAGNI in a timed round](oop-and-solid/oop-and-solid-interview-questions.md#11-dry-kiss-and-yagni-in-a-timed-round)

### [Design patterns in TypeScript](design-patterns/design-patterns-in-typescript-interview-questions.md)

12. [Singleton in Node.js, and why tests hate it](design-patterns/design-patterns-in-typescript-interview-questions.md#1-singleton-in-nodejs-and-why-tests-hate-it)
13. [Factory: who decides which class to build?](design-patterns/design-patterns-in-typescript-interview-questions.md#2-factory-who-decides-which-class-to-build)
14. [Builder: many optional fields, valid before use](design-patterns/design-patterns-in-typescript-interview-questions.md#3-builder-many-optional-fields-valid-before-use)
15. [Adapter: Razorpay and Stripe behind one interface](design-patterns/design-patterns-in-typescript-interview-questions.md#4-adapter-razorpay-and-stripe-behind-one-interface)
16. [Facade: one call over four services](design-patterns/design-patterns-in-typescript-interview-questions.md#5-facade-one-call-over-four-services)
17. [Decorator vs Proxy](design-patterns/design-patterns-in-typescript-interview-questions.md#6-decorator-vs-proxy)
18. [Strategy: replace the if-else pricing chain](design-patterns/design-patterns-in-typescript-interview-questions.md#7-strategy-replace-the-if-else-pricing-chain)
19. [Observer with Node's EventEmitter](design-patterns/design-patterns-in-typescript-interview-questions.md#8-observer-with-nodes-eventemitter)
20. [State: make illegal order transitions impossible](design-patterns/design-patterns-in-typescript-interview-questions.md#9-state-make-illegal-order-transitions-impossible)
21. [Command: undo and redo](design-patterns/design-patterns-in-typescript-interview-questions.md#10-command-undo-and-redo)
22. [Chain of Responsibility: validation like Express middleware](design-patterns/design-patterns-in-typescript-interview-questions.md#11-chain-of-responsibility-validation-like-express-middleware)
23. [Which pattern should I use? A cheat sheet](design-patterns/design-patterns-in-typescript-interview-questions.md#12-which-pattern-should-i-use-a-cheat-sheet)

### [Node.js concurrency and testable classes](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md)

24. [Node is single-threaded, so this wallet is safe, right?](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#1-node-is-single-threaded-so-this-wallet-is-safe-right)
25. [Fix it in one process with an async mutex](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#2-fix-it-in-one-process-with-an-async-mutex)
26. [Fix it across servers with optimistic locking](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#3-fix-it-across-servers-with-optimistic-locking)
27. [Idempotency keys: charge once, however often the client retries](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#4-idempotency-keys-charge-once-however-often-the-client-retries)
28. ["How would you test this?" Dependency injection with fakes](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#5-how-would-you-test-this-dependency-injection-with-fakes)
29. [From LLD to a real Express module: routes, services, repositories](node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#6-from-lld-to-a-real-express-module-routes-services-repositories)

### [Machine coding problems](machine-coding-problems/machine-coding-interview-questions.md)

30. [LRU cache with O(1) get and put](machine-coding-problems/machine-coding-interview-questions.md#1-lru-cache-with-o1-get-and-put)
31. [LRU cache follow-up: TTL and an injected clock](machine-coding-problems/machine-coding-interview-questions.md#2-lru-cache-follow-up-ttl-and-an-injected-clock)
32. [Logger with log levels](machine-coding-problems/machine-coding-interview-questions.md#3-logger-with-log-levels)
33. [Vending machine (State pattern)](machine-coding-problems/machine-coding-interview-questions.md#4-vending-machine-state-pattern)
34. [Elevator system: SCAN scheduling and choosing a car](machine-coding-problems/machine-coding-interview-questions.md#5-elevator-system-scan-scheduling-and-choosing-a-car)
35. [Snake and Ladder](machine-coding-problems/machine-coding-interview-questions.md#6-snake-and-ladder)
36. [Parking lot](machine-coding-problems/machine-coding-interview-questions.md#7-parking-lot)
37. [Rate limiter (token bucket)](machine-coding-problems/machine-coding-interview-questions.md#8-rate-limiter-token-bucket)
38. [Movie ticket booking (BookMyShow): seat holds and expiry](machine-coding-problems/machine-coding-interview-questions.md#9-movie-ticket-booking-bookmyshow-seat-holds-and-expiry)
39. [Splitwise: split strategies and simplify debts](machine-coding-problems/machine-coding-interview-questions.md#10-splitwise-split-strategies-and-simplify-debts)
40. [ATM cash dispenser with a note chain](machine-coding-problems/machine-coding-interview-questions.md#11-atm-cash-dispenser-with-a-note-chain)
41. [Pub-sub message queue with offsets and dead letters](machine-coding-problems/machine-coding-interview-questions.md#12-pub-sub-message-queue-with-offsets-and-dead-letters)
42. [Library management: copies, loans and fines](machine-coding-problems/machine-coding-interview-questions.md#13-library-management-copies-loans-and-fines)
43. [How to crack the 90-minute machine coding round](machine-coding-problems/machine-coding-interview-questions.md#14-how-to-crack-the-90-minute-machine-coding-round)

## More free interview prep

- [MERN Stack Interview Questions and Answers](https://github.com/ssukhawani/mern-interview-questions): 63 JavaScript, Node.js, Express, MongoDB and React questions with runnable code.

## Contributing

Found a mistake, or got asked an LLD question that isn't here? Open an issue or a pull request. Please keep the format: question, runnable example, real output, why, traps, and a one-line answer.

## License

MIT
