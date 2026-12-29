# Machine Coding Round and LLD Interview Questions: 13 Classic Problems in TypeScript

The low-level design problems interviewers ask most, each solved end to end in TypeScript with code you can run: LRU cache, logger, vending machine, elevator system, Snake and Ladder, parking lot, rate limiter, movie ticket booking (BookMyShow), Splitwise, ATM, pub-sub queue and library management, plus a plan for the 90-minute machine coding round.

Every solution follows the same shape you'd use in the interview: **pin the requirements, name the classes, code the core flow, run it, then the follow-ups.** Every example injects its clock or dice, so the output is the same every run and you can test edge cases without waiting.

Run any example from the repo root: `npx tsx machine-coding-problems/examples/<file>.ts`.

[← Back to all LLD interview questions](../README.md)

## Contents

1. [LRU cache with O(1) get and put](#1-lru-cache-with-o1-get-and-put)
2. [LRU cache follow-up: TTL and an injected clock](#2-lru-cache-follow-up-ttl-and-an-injected-clock)
3. [Logger with log levels](#3-logger-with-log-levels)
4. [Vending machine (State pattern)](#4-vending-machine-state-pattern)
5. [Elevator system: SCAN scheduling and choosing a car](#5-elevator-system-scan-scheduling-and-choosing-a-car)
6. [Snake and Ladder](#6-snake-and-ladder)
7. [Parking lot](#7-parking-lot)
8. [Rate limiter (token bucket)](#8-rate-limiter-token-bucket)
9. [Movie ticket booking (BookMyShow): seat holds and expiry](#9-movie-ticket-booking-bookmyshow-seat-holds-and-expiry)
10. [Splitwise: split strategies and simplify debts](#10-splitwise-split-strategies-and-simplify-debts)
11. [ATM cash dispenser with a note chain](#11-atm-cash-dispenser-with-a-note-chain)
12. [Pub-sub message queue with offsets and dead letters](#12-pub-sub-message-queue-with-offsets-and-dead-letters)
13. [Library management: copies, loans and fines](#13-library-management-copies-loans-and-fines)
14. [How to crack the 90-minute machine coding round](#14-how-to-crack-the-90-minute-machine-coding-round)

---

## 1. LRU cache with O(1) get and put

**Interview question:** "Design an LRU cache where `get` and `put` both run in constant time. Capacity 3: put A, B, C, get A, put D. Which key is evicted?"

**Requirements:** `get(key)` returns the value and marks the key as recently used. `put(key, value)` adds or updates; when full, it evicts the least recently used key. Both O(1).

```ts
// Interview question: design an LRU cache where get and put are both O(1).
// Capacity 3. Put A, B, C. Get A. Put D. Which key is gone?

class Node<K, V> {
  prev: Node<K, V> | null = null;
  next: Node<K, V> | null = null;
  constructor(public key: K, public value: V) {}
}

export class LRUCache<K, V> {
  private map = new Map<K, Node<K, V>>();
  private head = new Node<K, V>(null!, null!); // dummy: most recent side
  private tail = new Node<K, V>(null!, null!); // dummy: least recent side
  constructor(private capacity: number) {
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.unlink(node);
    this.addFront(node); // a read makes it the most recent
    return node.value;
  }

  put(key: K, value: V): void {
    const existing = this.map.get(key);
    if (existing) { existing.value = value; this.unlink(existing); this.addFront(existing); return; }
    const fresh = new Node(key, value);
    this.map.set(key, fresh);
    this.addFront(fresh);
    if (this.map.size > this.capacity) {
      const lru = this.tail.prev!; // the node just before the tail
      this.unlink(lru);
      this.map.delete(lru.key);
      console.log(`  evicted ${String(lru.key)}`);
    }
  }

  keys(): K[] { // most recent first
    const out: K[] = [];
    for (let n = this.head.next; n && n !== this.tail; n = n.next) out.push(n.key);
    return out;
  }

  private unlink(n: Node<K, V>) { n.prev!.next = n.next; n.next!.prev = n.prev; }
  private addFront(n: Node<K, V>) {
    n.next = this.head.next; n.prev = this.head;
    this.head.next!.prev = n; this.head.next = n;
  }
}

const cache = new LRUCache<string, number>(3);
cache.put('A', 1); cache.put('B', 2); cache.put('C', 3);
console.log('after A, B, C:', cache.keys().join(' '));
console.log('get A →', cache.get('A'), '| order:', cache.keys().join(' '));
cache.put('D', 4);
console.log('after put D:', cache.keys().join(' '));
console.log('get B →', cache.get('B'));
cache.put('C', 30);
console.log('update C:', cache.keys().join(' '), '| C =', cache.get('C'));
```

<sub>Run it: `npx tsx machine-coding-problems/examples/lru-cache-map-doubly-linked-list.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
after A, B, C: C B A
get A → 1 | order: A C B
  evicted B
after put D: D A C
get B → undefined
update C: C D A | C = 30
```
</details>

**Why:** Two structures, two jobs. The `Map` finds any node in one step. The **doubly linked list** keeps recency order, most recent at the head, and unlinks any node in one step because each node knows its neighbours. Get A moves A to the front, so when D arrives the node before the tail is B. Two **dummy nodes** (head and tail) mean you never check for `null` at the ends.

**Traps:**

- Forgetting to move the node on `get`. The cache still "works", but it's first in, first out, not LRU.
- Scanning for the oldest key on eviction. That's O(n); expect to be asked to fix it.
- A JavaScript `Map` remembers insertion order, so delete-then-set moves a key to the end, and `map.keys().next()` is the oldest. It's a valid O(1) shortcut (used in the next question), but interviewers usually want the linked list, so write the list and mention the trick.

**Say it in the interview:**
> A hash map gives O(1) lookup and a doubly linked list gives O(1) recency updates and eviction. Get moves the node to the front; put evicts the node before the tail.

---

## 2. LRU cache follow-up: TTL and an injected clock

**Interview question:** "Now add expiry. And how do you test it without waiting a second?"

```ts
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
```

<sub>Run it: `npx tsx machine-coding-problems/examples/lru-cache-with-ttl-injected-clock.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
at 999 ms : session-abc
at 1000 ms: undefined
custom ttl 50, at +49: short
custom ttl 50, at +50: undefined
```
</details>

**Why:** Each entry stores `expiresAt`. `get` checks it first and treats an expired entry as a miss (**lazy expiry**: no background timer). The clock is injected, so the test moves time from 999 to 1000 by setting a number. An entry expires at exactly `put time + ttl`, which is why 1000 is a miss.

**Say it in the interview:**
> I store an expiry per entry and check it on read, so there's no timer to manage, and I inject the clock so tests control time.

---

## 3. Logger with log levels

**Interview question:** "INFO and above go to the console. ERROR also goes to a file and a remote service. Adding a Slack output mustn't change the Logger."

```ts
// Interview question: design a logger. INFO goes to the console, ERROR also goes to a file and a remote sink.
// Adding a Slack sink must not change the Logger class.

enum Level { DEBUG = 10, INFO = 20, WARN = 30, ERROR = 40 }

interface Sink { name: string; write(line: string): void }
const memory: Record<string, string[]> = { console: [], file: [], remote: [] };
const sink = (name: string): Sink => ({ name, write: (l) => memory[name].push(l) });

// Each handler decides: handle it, and/or pass it on (Chain of Responsibility)
abstract class LevelHandler {
  private next?: LevelHandler;
  constructor(protected min: Level, protected sinks: Sink[]) {}
  setNext(h: LevelHandler) { this.next = h; return h; }
  handle(level: Level, line: string) {
    if (level >= this.min) this.sinks.forEach((s) => s.write(line));
    this.next?.handle(level, line);
  }
}
class ConsoleHandler extends LevelHandler {}
class AlertHandler extends LevelHandler {}

class Logger {
  constructor(private chain: LevelHandler, private minLevel: Level, private clock = () => '12:00:00') {}
  private log(level: Level, msg: string) {
    if (level < this.minLevel) return; // cheap early exit
    this.chain.handle(level, `${this.clock()} [${Level[level]}] ${msg}`);
  }
  debug(m: string) { this.log(Level.DEBUG, m); }
  info(m: string) { this.log(Level.INFO, m); }
  warn(m: string) { this.log(Level.WARN, m); }
  error(m: string) { this.log(Level.ERROR, m); }
}

const chain = new ConsoleHandler(Level.INFO, [sink('console')]);
chain.setNext(new AlertHandler(Level.ERROR, [sink('file'), sink('remote')]));
const log = new Logger(chain, Level.INFO);

log.debug('cache warmed');      // below minLevel: dropped
log.info('server started on :3000');
log.warn('slow query 820ms');
log.error('payment webhook failed');

for (const [name, lines] of Object.entries(memory)) console.log(`${name.padEnd(7)} ${lines.length} →`, lines);
```

<sub>Run it: `npx tsx machine-coding-problems/examples/logger-log-levels-chain.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
console 3 → [
  '12:00:00 [INFO] server started on :3000',
  '12:00:00 [WARN] slow query 820ms',
  '12:00:00 [ERROR] payment webhook failed'
]
file    1 → [ '12:00:00 [ERROR] payment webhook failed' ]
remote  1 → [ '12:00:00 [ERROR] payment webhook failed' ]
```
</details>

**Why:** Levels are numbers, so "at least WARN" is a comparison. The Logger drops anything below its minimum level early, then hands the line to a **chain of handlers**; each writes to its sinks if the level is high enough and always passes it on. Outputs (**sinks**) sit behind one interface, so Slack is a new sink and maybe a new handler, with no change to `Logger`. The clock is injected so the output is stable.

**Follow-ups:** async buffering (collect lines and flush every N ms so logging never blocks a request), structured JSON logs, and a correlation ID per request.

**Say it in the interview:**
> Each level handler decides to log or pass on, and outputs are pluggable sinks behind one interface. New outputs are new sinks; the Logger never changes.

---

## 4. Vending machine (State pattern)

**Interview question:** "What happens if someone presses 'select' before inserting money? And when the item sells out?"

```ts
// Interview question: design a vending machine. What happens if you press "select" before inserting money?

interface State {
  name: string;
  insert(m: VendingMachine, coins: number): string;
  select(m: VendingMachine, item: string): string;
  cancel(m: VendingMachine): string;
}

class VendingMachine {
  balance = 0;
  state: State = Idle;
  stock = new Map([['chips', { price: 20, qty: 1 }], ['soda', { price: 35, qty: 3 }]]);
  insert(c: number) { return this.state.insert(this, c); }
  select(i: string) { return this.state.select(this, i); }
  cancel() { return this.state.cancel(this); }
}

const Idle: State = {
  name: 'Idle',
  insert(m, c) { m.balance += c; m.state = HasMoney; return `balance ${m.balance}`; },
  select() { return '✗ insert money first'; },
  cancel() { return 'nothing to refund'; },
};

const HasMoney: State = {
  name: 'HasMoney',
  insert(m, c) { m.balance += c; return `balance ${m.balance}`; },
  select(m, item) {
    const p = m.stock.get(item);
    if (!p || p.qty === 0) return `✗ ${item} is sold out`;
    if (m.balance < p.price) return `✗ need ${p.price - m.balance} more`;
    p.qty--;
    const change = m.balance - p.price;
    m.balance = 0; m.state = Idle;
    return `✓ dispensed ${item}, change ${change}`;
  },
  cancel(m) { const r = m.balance; m.balance = 0; m.state = Idle; return `refunded ${r}`; },
};

const vm = new VendingMachine();
const step = (label: string, out: string) => console.log(`${label.padEnd(16)} ${out.padEnd(30)} [state: ${vm.state.name}]`);
step('select chips', vm.select('chips'));
step('insert 10', vm.insert(10));
step('select chips', vm.select('chips'));
step('insert 20', vm.insert(20));
step('select chips', vm.select('chips'));
step('insert 50', vm.insert(50));
step('select chips', vm.select('chips'));
step('cancel', vm.cancel());
```

<sub>Run it: `npx tsx machine-coding-problems/examples/vending-machine-state-pattern.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
select chips     ✗ insert money first           [state: Idle]
insert 10        balance 10                     [state: HasMoney]
select chips     ✗ need 10 more                 [state: HasMoney]
insert 20        balance 30                     [state: HasMoney]
select chips     ✓ dispensed chips, change 10   [state: Idle]
insert 50        balance 50                     [state: HasMoney]
select chips     ✗ chips is sold out            [state: HasMoney]
cancel           refunded 50                    [state: Idle]
```
</details>

**Why:** The machine delegates every button press to its current **state object**. `Idle` refuses `select`; `HasMoney` accepts coins, checks stock and price, dispenses and gives change. Each state lists only the moves it allows, so "dispense with no money" can't happen. When chips sold out, the machine stayed in `HasMoney` with ₹50, so the user could pick something else or cancel and get a refund.

**Follow-ups:** a `Dispensing` state that locks the buttons, coin denominations for change (see the [ATM](#11-atm-cash-dispenser-with-a-note-chain)), and an admin restock mode.

**Say it in the interview:**
> I model each machine state as an object with its own allowed actions, so invalid steps are impossible and new states don't touch old ones.

---

## 5. Elevator system: SCAN scheduling and choosing a car

**Interview question:** "The elevator is at floor 5 going up, with requests for 9, 4, 6 and 1. In what order does it stop? Then: two cars, a call at floor 7. Which one goes?"

```ts
// Interview question: design an elevator. It's at floor 5 going up, with requests for 9, 4, 6 and 1.
// In what order does it stop? Then, which of two elevators takes a new call?

type Dir = 'UP' | 'DOWN' | 'IDLE';

interface SchedulingStrategy { order(current: number, dir: Dir, stops: number[]): number[] }

// SCAN (the "elevator algorithm"): keep going in the current direction, then sweep back
const scan: SchedulingStrategy = {
  order(cur, dir, stops) {
    const up = stops.filter((f) => f >= cur).sort((a, b) => a - b);
    const down = stops.filter((f) => f < cur).sort((a, b) => b - a);
    return dir === 'DOWN' ? [...down, ...up] : [...up, ...down];
  },
};
// Nearest first: greedy, can starve far floors
const nearest: SchedulingStrategy = {
  order(cur, _dir, stops) {
    const left = [...stops], out: number[] = [];
    let at = cur;
    while (left.length) {
      left.sort((a, b) => Math.abs(a - at) - Math.abs(b - at));
      at = left.shift()!; out.push(at);
    }
    return out;
  },
};

class Elevator {
  constructor(public id: string, public floor: number, public dir: Dir) {}
}

class Controller {
  constructor(private elevators: Elevator[]) {}
  // pick the car with the lowest cost: distance, plus a penalty if it's moving away
  assign(callFloor: number): Elevator {
    const cost = (e: Elevator) => {
      const d = Math.abs(e.floor - callFloor);
      const movingAway = (e.dir === 'UP' && callFloor < e.floor) || (e.dir === 'DOWN' && callFloor > e.floor);
      return d + (movingAway ? 20 : 0);
    };
    return [...this.elevators].sort((a, b) => cost(a) - cost(b))[0];
  }
}

const requests = [9, 4, 6, 1];
console.log('SCAN from 5 going up:   ', scan.order(5, 'UP', requests).join(' → '));
console.log('nearest-first from 5:   ', nearest.order(5, 'UP', requests).join(' → '));

const ctrl = new Controller([new Elevator('E1', 4, 'DOWN'), new Elevator('E2', 9, 'DOWN')]);
console.log('call at floor 7 goes to:', ctrl.assign(7).id, '(E1 is closer but moving away)');
console.log('call at floor 2 goes to:', ctrl.assign(2).id);
```

<sub>Run it: `npx tsx machine-coding-problems/examples/elevator-system-scan-scheduling.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
SCAN from 5 going up:    6 → 9 → 4 → 1
nearest-first from 5:    4 → 6 → 9 → 1
call at floor 7 goes to: E2 (E1 is closer but moving away)
call at floor 2 goes to: E1
```
</details>

**Why:** **SCAN** (the "elevator algorithm") keeps moving in its direction, serving 6 and 9, then sweeps back for 4 and 1. Nearest-first chases the closest floor each time, so it reverses direction twice and, under load, can starve far floors. Scheduling is a **Strategy**, so you can swap it per building. The controller scores each car by distance, with a penalty for moving away from the caller, which is why E2 at floor 9 coming down beats E1 at floor 4 going down.

**Classes:** `Elevator` (floor, direction, its own stop list and state), `Request`, `Controller` (assigns calls), `SchedulingStrategy`.

**Say it in the interview:**
> A controller assigns each call to the best car, and each car orders its stops with a swappable scheduling Strategy, SCAN by default, so it doesn't bounce or starve floors.

---

## 6. Snake and Ladder

**Interview question:** "Design Snake and Ladder for N players. The dice must be testable. Who wins this game?"

```ts
// Interview question: design Snake and Ladder. The dice must be testable. Who wins this game?

interface Dice { roll(): number }

// A scripted dice for tests and demos (a real one would use Math.random)
class ScriptedDice implements Dice {
  private i = 0;
  constructor(private rolls: number[]) {}
  roll() { return this.rolls[this.i++ % this.rolls.length]; }
}

class Board {
  // the board is dumb: size and jumps only
  constructor(readonly size: number, private jumps: Map<number, number>) {}
  move(from: number, roll: number): { to: number; note: string } {
    const target = from + roll;
    if (target > this.size) return { to: from, note: 'overshoot, stays' }; // must land exactly
    const jump = this.jumps.get(target);
    if (jump === undefined) return { to: target, note: '' };
    return { to: jump, note: jump > target ? `ladder ${target}→${jump}` : `snake ${target}→${jump}` };
  }
}

class Game {
  private pos = new Map<string, number>();
  constructor(private board: Board, private dice: Dice, private players: string[]) {
    players.forEach((p) => this.pos.set(p, 0));
  }
  play(maxTurns = 100): string {
    for (let turn = 0; turn < maxTurns; turn++) {
      const p = this.players[turn % this.players.length];
      const roll = this.dice.roll();
      const { to, note } = this.board.move(this.pos.get(p)!, roll);
      this.pos.set(p, to);
      console.log(`${p} rolls ${roll} → ${to}${note ? ` (${note})` : ''}`);
      if (to === this.board.size) return `${p} wins`;
    }
    return 'no winner';
  }
}

const board = new Board(20, new Map([[3, 11], [6, 17], [14, 4], [19, 7]]));
const game = new Game(board, new ScriptedDice([3, 6, 5, 2, 4, 1, 3, 6]), ['Asha', 'Ravi']);
console.log(game.play());
```

<sub>Run it: `npx tsx machine-coding-problems/examples/snake-and-ladder-game.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
Asha rolls 3 → 11 (ladder 3→11)
Ravi rolls 6 → 17 (ladder 6→17)
Asha rolls 5 → 16
Ravi rolls 2 → 7 (snake 19→7)
Asha rolls 4 → 20
Asha wins
```
</details>

**Why:** The `Board` is dumb: a size and a map of jumps (start → end; going up is a ladder, going down is a snake). The `Game` owns turns and the win rule. `Dice` is an interface, so a scripted dice makes the game repeatable in tests, while production uses a random one. Overshooting the last square leaves the player where they are, a rule you should confirm with the interviewer.

**Follow-up, chess:** same skeleton, but each `Piece` subclass owns its move rules (`canMove(from, to, board)`), and the game checks turn order, check and checkmate.

**Say it in the interview:**
> I keep the board dumb, put the rules in the game and in each piece, inject the dice, and run turns through one loop.

---

## 7. Parking lot

**Interview question:** "Design a parking lot with bike, car and truck spots, tickets at entry and an hourly fee at exit."

```ts
// Interview question: design a parking lot with bike, car and truck spots, tickets and hourly fees.

type VehicleType = 'BIKE' | 'CAR' | 'TRUCK';
const fits: Record<VehicleType, VehicleType[]> = { BIKE: ['BIKE', 'CAR'], CAR: ['CAR'], TRUCK: ['TRUCK'] }; // a bike may use a car spot

class Spot { occupiedBy?: string; constructor(readonly id: string, readonly type: VehicleType) {} }
class Ticket { constructor(readonly id: string, readonly plate: string, readonly spot: Spot, readonly inAt: number) {} }

interface FeePolicy { fee(type: VehicleType, hours: number): number }
const hourly: FeePolicy = {
  fee(type, hours) {
    const rate = { BIKE: 10, CAR: 30, TRUCK: 80 }[type];
    return Math.max(1, Math.ceil(hours)) * rate; // first hour always charged
  },
};

class ParkingLot {
  private tickets = new Map<string, Ticket>();
  private seq = 0;
  constructor(private spots: Spot[], private fees: FeePolicy, private clock: () => number) {}

  park(plate: string, type: VehicleType): Ticket {
    const spot = this.spots.find((s) => !s.occupiedBy && fits[type].includes(s.type));
    if (!spot) throw new Error(`No spot for ${type} ${plate}`);
    spot.occupiedBy = plate;
    const t = new Ticket(`T${++this.seq}`, plate, spot, this.clock());
    this.tickets.set(t.id, t);
    return t;
  }

  exit(ticketId: string, type: VehicleType): number {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('Invalid ticket');
    this.tickets.delete(ticketId);
    t.spot.occupiedBy = undefined;
    const hours = (this.clock() - t.inAt) / 3_600_000;
    return this.fees.fee(type, hours);
  }

  free(): string { return this.spots.filter((s) => !s.occupiedBy).map((s) => s.id).join(',') || 'none'; }
}

let now = 0;
const H = 3_600_000;
const lot = new ParkingLot([new Spot('B1', 'BIKE'), new Spot('C1', 'CAR'), new Spot('C2', 'CAR'), new Spot('T1', 'TRUCK')], hourly, () => now);

const car = lot.park('KA01AB1234', 'CAR');
const bike1 = lot.park('KA05X1', 'BIKE');
const bike2 = lot.park('KA05X2', 'BIKE'); // bike spot taken, so it uses a car spot
console.log(`car → ${car.spot.id}, bike1 → ${bike1.spot.id}, bike2 → ${bike2.spot.id} | free: ${lot.free()}`);
try { lot.park('KA09C9', 'CAR'); } catch (e) { console.log('✗', (e as Error).message); }

now = 2.5 * H;
console.log(`car exits after 2.5 h → ₹${lot.exit(car.id, 'CAR')} | free: ${lot.free()}`);
now = 2.5 * H + 10 * 60_000;
console.log(`bike1 exits → ₹${lot.exit(bike1.id, 'BIKE')}`);
```

<sub>Run it: `npx tsx machine-coding-problems/examples/parking-lot-design.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
car → C1, bike1 → B1, bike2 → C2 | free: T1
✗ No spot for CAR KA09C9
car exits after 2.5 h → ₹90 | free: C1,T1
bike1 exits → ₹30
```
</details>

**Why:** A `fits` table says which spot types a vehicle can use (here a bike may take a car spot, so bike2 got C2). `park` finds a spot, marks it and issues a `Ticket` with the entry time. `exit` frees the spot and asks a `FeePolicy` for the price: 2.5 hours rounds up to 3 × ₹30 = ₹90, and 10 minutes is still one full hour. Pricing is its own policy class, so weekend rates or monthly passes don't touch `ParkingLot`.

**Follow-ups:** multiple floors and entry gates (spot search per floor, nearest first), two gates assigning the same spot (make "find and mark" atomic), and a display board that subscribes to spot events.

**Say it in the interview:**
> Spots, vehicles and tickets are plain classes, a fit table decides which vehicle goes where, and fees live in a swappable policy, so new vehicle types and pricing rules don't change the lot.

---

## 8. Rate limiter (token bucket)

**Interview question:** "Allow 5 requests per user, refilling 1 token per second. Seven requests arrive at once. Which pass? And two seconds later?"

```ts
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
```

<sub>Run it: `npx tsx machine-coding-problems/examples/rate-limiter-token-bucket.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
7 requests at t=0s:   ✓ ✓ ✓ ✓ ✓ ✗ 429 ✗ 429
3 requests at t=2s:   ✓ ✓ ✗ 429
other user at t=2s:   ✓
```
</details>

**Why:** Each user has a bucket of 5 tokens. A request takes one; an empty bucket means `429 Too Many Requests`. Tokens refill based on elapsed time, calculated when a request arrives, so no timer runs. After 2 seconds, 2 tokens are back, so 2 of 3 pass. Users have separate buckets.

**Follow-ups:** fixed window vs sliding window vs token bucket (bursts at window edges), and moving buckets to Redis with an atomic script so every server shares the limit.

**Say it in the interview:**
> A token bucket allows short bursts up to its capacity and refills at a steady rate. I keep one bucket per user, compute the refill on each request, and move it to Redis when there's more than one server.

---

## 9. Movie ticket booking (BookMyShow): seat holds and expiry

**Interview question:** "Two users click seat A2 at the same moment. How do you hold seats, expire unpaid holds, and confirm only after payment?"

```ts
// Interview question (BookMyShow LLD): two users click seat A2 at the same moment.
// How do you hold seats, expire holds, and confirm only after payment?

type SeatState = { status: 'FREE' } | { status: 'HELD'; by: string; until: number } | { status: 'BOOKED'; by: string };

class Show {
  seats = new Map<string, SeatState>();
  constructor(readonly id: string, seatIds: string[]) { seatIds.forEach((s) => this.seats.set(s, { status: 'FREE' })); }
}

class BookingService {
  constructor(private show: Show, private clock: () => number, private holdMs = 5 * 60_000) {}

  private isFree(id: string) {
    const s = this.show.seats.get(id);
    if (!s) return false;
    if (s.status === 'FREE') return true;
    return s.status === 'HELD' && s.until <= this.clock(); // an expired hold counts as free
  }

  // all-or-nothing hold. This check-and-set runs with no await inside, so nothing can interleave
  // in one Node process. Across servers, do the same with one atomic DB update per seat.
  hold(user: string, seatIds: string[]): string {
    const taken = seatIds.filter((id) => !this.isFree(id));
    if (taken.length) return `✗ ${user}: ${taken.join(',')} not available`;
    seatIds.forEach((id) => this.show.seats.set(id, { status: 'HELD', by: user, until: this.clock() + this.holdMs }));
    return `✓ ${user} holds ${seatIds.join(',')} for 5 min`;
  }

  confirm(user: string, seatIds: string[], paymentOk: boolean): string {
    const valid = seatIds.every((id) => {
      const s = this.show.seats.get(id)!;
      return s.status === 'HELD' && s.by === user && s.until > this.clock();
    });
    if (!valid) return `✗ ${user}: hold expired or not yours, payment not taken`;
    if (!paymentOk) { seatIds.forEach((id) => this.show.seats.set(id, { status: 'FREE' })); return `✗ ${user}: payment failed, seats released`; }
    seatIds.forEach((id) => this.show.seats.set(id, { status: 'BOOKED', by: user }));
    return `✓ ${user} booked ${seatIds.join(',')}`;
  }

  map() { return [...this.show.seats].map(([id, s]) => `${id}:${this.isFree(id) ? 'FREE' : s.status}`).join(' '); }
}

let now = 0;
const svc = new BookingService(new Show('avatar-7pm', ['A1', 'A2', 'A3']), () => now);

console.log(svc.hold('asha', ['A1', 'A2']));
console.log(svc.hold('ravi', ['A2', 'A3']));   // A2 is held, so nothing is held for ravi
console.log(svc.hold('ravi', ['A3']));
console.log(svc.map());

now = 6 * 60_000;                               // asha took 6 minutes to pay
console.log(svc.confirm('asha', ['A1', 'A2'], true));
console.log(svc.hold('meera', ['A1']));         // the expired hold is free again
console.log(svc.confirm('meera', ['A1'], true));
console.log(svc.map());
```

<sub>Run it: `npx tsx machine-coding-problems/examples/movie-ticket-booking-seat-hold.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ asha holds A1,A2 for 5 min
✗ ravi: A2 not available
✓ ravi holds A3 for 5 min
A1:HELD A2:HELD A3:HELD
✗ asha: hold expired or not yours, payment not taken
✓ meera holds A1 for 5 min
✓ meera booked A1
A1:BOOKED A2:FREE A3:FREE
```
</details>

**Why:** A seat is `FREE`, `HELD` (by a user, until a time) or `BOOKED`. `hold` is **all or nothing**: Ravi asked for A2 and A3, A2 was taken, so he got neither and retried with A3 alone. An expired hold counts as free, with no cron job needed. `confirm` checks the hold is still yours and still valid *before* charging. Asha took 6 minutes, so her hold expired, she wasn't charged, and Meera got A1.

**Concurrency:** within one Node process the check-and-set has no `await` inside, so nothing can interleave. Across servers, make each seat update atomic in the database (`updateOne({ showId, seat, status: 'FREE' }, { $set: { status: 'HELD', ... } })`), or use a transaction for multi-seat holds. See [optimistic locking](../node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md#3-fix-it-across-servers-with-optimistic-locking).

**Classes:** `Movie`, `Theatre`, `Screen`, `Show`, `Seat`, `Booking`, `Payment`, `BookingService`.

**Say it in the interview:**
> I hold seats with an expiry, take the hold atomically and all or nothing, and confirm the booking only after payment succeeds while the hold is still valid.

---

## 10. Splitwise: split strategies and simplify debts

**Interview question:** "Three friends, three expenses: equal, exact amounts and percentages. Who pays whom, in the fewest payments?"

```ts
// Interview question (Splitwise LLD): 3 friends, 3 expenses with equal, exact and percent splits.
// Who pays whom, in the fewest payments?

type Split = Map<string, number>;
interface SplitStrategy { split(amount: number, people: string[], meta?: number[]): Split }

const equal: SplitStrategy = { split: (amt, ppl) => new Map(ppl.map((p) => [p, amt / ppl.length])) };
const exact: SplitStrategy = {
  split(amt, ppl, meta = []) {
    if (meta.reduce((a, b) => a + b, 0) !== amt) throw new Error('exact amounts must add up to the total');
    return new Map(ppl.map((p, i) => [p, meta[i]]));
  },
};
const percent: SplitStrategy = {
  split(amt, ppl, meta = []) {
    if (meta.reduce((a, b) => a + b, 0) !== 100) throw new Error('percentages must add up to 100');
    return new Map(ppl.map((p, i) => [p, (amt * meta[i]) / 100]));
  },
};

class Ledger {
  private net = new Map<string, number>(); // + means the group owes them, - means they owe
  addExpense(paidBy: string, amount: number, people: string[], strategy: SplitStrategy, meta?: number[]) {
    const shares = strategy.split(amount, people, meta);
    this.bump(paidBy, amount);
    for (const [p, share] of shares) this.bump(p, -share);
  }
  private bump(p: string, v: number) { this.net.set(p, Math.round(((this.net.get(p) ?? 0) + v) * 100) / 100); }
  balances() { return Object.fromEntries(this.net); }

  // Greedy: biggest debtor pays biggest creditor, repeat. At most n-1 payments.
  simplify(): string[] {
    const creditors = [...this.net].filter(([, v]) => v > 0).map(([p, v]) => ({ p, v }));
    const debtors = [...this.net].filter(([, v]) => v < 0).map(([p, v]) => ({ p, v: -v }));
    const out: string[] = [];
    while (creditors.length && debtors.length) {
      creditors.sort((a, b) => b.v - a.v); debtors.sort((a, b) => b.v - a.v);
      const c = creditors[0], d = debtors[0], pay = Math.min(c.v, d.v);
      out.push(`${d.p} pays ${c.p} ₹${pay}`);
      c.v -= pay; d.v -= pay;
      if (c.v < 0.01) creditors.shift();
      if (d.v < 0.01) debtors.shift();
    }
    return out;
  }
}

const l = new Ledger();
l.addExpense('Asha', 900, ['Asha', 'Ravi', 'Meera'], equal);            // dinner
l.addExpense('Ravi', 600, ['Asha', 'Ravi', 'Meera'], exact, [100, 200, 300]); // cab
l.addExpense('Meera', 1200, ['Asha', 'Ravi', 'Meera'], percent, [50, 25, 25]); // hotel
console.log('net balances:', l.balances());
console.log(l.simplify().join('\n'));
try { l.addExpense('Asha', 100, ['Asha', 'Ravi'], percent, [60, 30]); } catch (e) { console.log('✗', (e as Error).message); }
```

<sub>Run it: `npx tsx machine-coding-problems/examples/splitwise-simplify-debts.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
net balances: { Asha: -100, Ravi: -200, Meera: 300 }
Ravi pays Meera ₹200
Asha pays Meera ₹100
✗ percentages must add up to 100
```
</details>

**Why:** Each split type is a **Strategy** that turns an amount into shares, and validates its own input (percentages must add up to 100). The `Ledger` keeps one **net balance** per person: what they paid minus their shares. Simplifying is a greedy loop: the biggest debtor pays the biggest creditor until everyone is at zero. Three expenses become two payments. Amounts are rounded to paise to avoid floating-point drift.

**Traps:** storing every pairwise debt (n² records) instead of net balances, and using floats for money. In production, store integer paise.

**Say it in the interview:**
> Split types are Strategies, balances live in a ledger as one net number per person, and a greedy pass from the biggest debtor to the biggest creditor settles the group in at most n-1 payments.

---

## 11. ATM cash dispenser with a note chain

**Interview question:** "Dispense ₹2,800 with ₹2000, ₹500 and ₹100 notes. What happens when the notes run low?"

```ts
// Interview question (ATM LLD): dispense ₹2,800 with ₹2000, ₹500 and ₹100 notes. What if notes run out?

class NoteHandler {
  private next?: NoteHandler;
  constructor(readonly note: number, public count: number) {}
  setNext(h: NoteHandler) { this.next = h; return h; }

  // plan only: work out the notes without touching the counts yet
  plan(amount: number, out: Map<number, number> = new Map()): Map<number, number> | null {
    const use = Math.min(Math.floor(amount / this.note), this.count);
    if (use) out.set(this.note, use);
    const left = amount - use * this.note;
    if (left === 0) return out;
    return this.next ? this.next.plan(left, out) : null;
  }
}

class Atm {
  constructor(private chain: NoteHandler, private handlers: NoteHandler[], private balance: number) {}
  withdraw(amount: number): string {
    if (amount % 100) return `✗ ₹${amount}: must be a multiple of 100`;
    if (amount > this.balance) return `✗ ₹${amount}: insufficient balance`;
    const plan = this.chain.plan(amount);
    if (!plan) return `✗ ₹${amount}: can't make this with the notes left`;
    // debit and dispense together, so money and notes never disagree
    this.balance -= amount;
    for (const h of this.handlers) h.count -= plan.get(h.note) ?? 0;
    return `✓ ₹${amount} → ` + [...plan].map(([n, c]) => `${c} x ₹${n}`).join(', ');
  }
  notes() { return this.handlers.map((h) => `₹${h.note}:${h.count}`).join(' '); }
}

const h2000 = new NoteHandler(2000, 1), h500 = new NoteHandler(500, 2), h100 = new NoteHandler(100, 5);
h2000.setNext(h500).setNext(h100);
const atm = new Atm(h2000, [h2000, h500, h100], 10_000);

console.log(atm.withdraw(2800), '| left', atm.notes());
console.log(atm.withdraw(2800), '| left', atm.notes());
console.log(atm.withdraw(750));
console.log(atm.withdraw(600), '| left', atm.notes());
```

<sub>Run it: `npx tsx machine-coding-problems/examples/atm-cash-dispenser-chain.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ ₹2800 → 1 x ₹2000, 1 x ₹500, 3 x ₹100 | left ₹2000:0 ₹500:1 ₹100:2
✗ ₹2800: can't make this with the notes left | left ₹2000:0 ₹500:1 ₹100:2
✗ ₹750: must be a multiple of 100
✓ ₹600 → 1 x ₹500, 1 x ₹100 | left ₹2000:0 ₹500:0 ₹100:1
```
</details>

**Why:** Each note size is a handler in a **chain**: take as many of my notes as fit, pass the rest on. The chain only *plans*; the ATM debits the account and removes the notes together only when the whole amount can be made, so money and notes never disagree. The second ₹2,800 fails because the ₹2000 note is gone and there aren't enough smaller ones.

**Traps:** greedy can fail where another mix works. With only ₹500 and ₹200 notes, greedy takes one ₹500 for ₹600 and is stuck with ₹100, though 3 × ₹200 works. Mention it, and say a small search over counts fixes it when the denominations aren't "nice".

**Classes and states:** `Card`, `Account`, `Atm` with states `Idle → CardInserted → PinVerified → Dispensing`, and a 3-tries PIN lock.

**Say it in the interview:**
> ATM states guard each step, a denomination chain plans the notes, and I debit and dispense only when the whole amount can be made, so the two never disagree.

---

## 12. Pub-sub message queue with offsets and dead letters

**Interview question:** "Design an in-memory message queue. A failing subscriber mustn't block the others."

```ts
// Interview question: design an in-memory pub-sub queue. A slow or failing subscriber must not block others.

type Msg = { id: number; body: string; attempts: number };

class Topic {
  log: Msg[] = [];          // append-only, never removed on read
  deadLetters: Msg[] = [];
  private seq = 0;
  publish(body: string) { this.log.push({ id: ++this.seq, body, attempts: 0 }); }
}

class Subscriber {
  offset = 0; // each subscriber tracks its own position in the log
  constructor(readonly name: string, private handler: (m: Msg) => void, private maxRetries = 3) {}

  poll(topic: Topic) {
    while (this.offset < topic.log.length) {
      const m = topic.log[this.offset];
      let tries = 0;
      for (;;) {
        try { this.handler(m); console.log(`  ${this.name} ✓ #${m.id} ${m.body}`); break; }
        catch {
          tries++;
          if (tries >= this.maxRetries) {
            topic.deadLetters.push({ ...m, attempts: tries });
            console.log(`  ${this.name} ✗ #${m.id} after ${tries} tries → dead-letter`);
            break;
          }
        }
      }
      this.offset++;
    }
  }
}

const orders = new Topic();
const email = new Subscriber('email    ', () => {});
const analytics = new Subscriber('analytics', (m) => { if (m.body.includes('bad')) throw new Error('parse error'); });

orders.publish('order 1 placed');
orders.publish('order 2 bad payload');
orders.publish('order 3 placed');

console.log('email polls:');     email.poll(orders);
console.log('analytics polls:'); analytics.poll(orders);
orders.publish('order 4 placed');
console.log('email polls again:'); email.poll(orders);
console.log(`offsets → email ${email.offset}, analytics ${analytics.offset} | dead letters: ${orders.deadLetters.map((m) => '#' + m.id).join(',')}`);
```

<sub>Run it: `npx tsx machine-coding-problems/examples/pub-sub-queue-offsets-dead-letter.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
email polls:
  email     ✓ #1 order 1 placed
  email     ✓ #2 order 2 bad payload
  email     ✓ #3 order 3 placed
analytics polls:
  analytics ✓ #1 order 1 placed
  analytics ✗ #2 after 3 tries → dead-letter
  analytics ✓ #3 order 3 placed
email polls again:
  email     ✓ #4 order 4 placed
offsets → email 4, analytics 3 | dead letters: #2
```
</details>

**Why:** A topic is an **append-only log**; reading never removes a message. Each subscriber keeps its own **offset**, so email can be at 4 while analytics is at 3. A message that keeps failing is retried 3 times, then parked in a **dead-letter** topic so the subscriber can move on. Publishers never wait for consumers. This is the same model as Kafka's consumer offsets.

**Say it in the interview:**
> Each subscriber tracks its own offset in an append-only log, failed messages retry then move to a dead-letter topic, and publishers never wait on consumers.

---

## 13. Library management: copies, loans and fines

**Interview question:** "Design a library system. Members borrow up to 2 books for 14 days; late returns cost ₹5 a day."

```ts
// Interview question: design a library system. A member can borrow 2 books, fines are ₹5 a day late.

const DAY = 86_400_000;

class Book { constructor(readonly isbn: string, readonly title: string) {} }
class Copy { onLoan = false; constructor(readonly id: string, readonly book: Book) {} } // a title has many copies
class Member { loans: Loan[] = []; constructor(readonly id: string, readonly name: string) {} }
class Loan { returnedAt?: number; constructor(readonly copy: Copy, readonly member: Member, readonly due: number) {} }

interface FinePolicy { fine(due: number, returned: number): number }
const perDay: FinePolicy = { fine: (due, ret) => Math.max(0, Math.ceil((ret - due) / DAY)) * 5 };

class Library {
  constructor(private copies: Copy[], private fines: FinePolicy, private clock: () => number, private maxLoans = 2) {}

  borrow(m: Member, isbn: string): string {
    if (m.loans.filter((l) => !l.returnedAt).length >= this.maxLoans) return `✗ ${m.name}: loan limit reached`;
    const copy = this.copies.find((c) => c.book.isbn === isbn && !c.onLoan);
    if (!copy) return `✗ ${m.name}: no free copy of ${isbn}`;
    copy.onLoan = true;
    m.loans.push(new Loan(copy, m, this.clock() + 14 * DAY));
    return `✓ ${m.name} borrowed ${copy.book.title} (${copy.id})`;
  }

  giveBack(m: Member, copyId: string): string {
    const loan = m.loans.find((l) => l.copy.id === copyId && !l.returnedAt);
    if (!loan) return '✗ no such loan';
    loan.returnedAt = this.clock();
    loan.copy.onLoan = false;
    return `✓ ${m.name} returned ${copyId}, fine ₹${this.fines.fine(loan.due, loan.returnedAt)}`;
  }
}

let now = 0;
const ddia = new Book('978-1', 'Designing Data-Intensive Apps');
const clean = new Book('978-2', 'Clean Code');
const lib = new Library([new Copy('c1', ddia), new Copy('c2', ddia), new Copy('c3', clean)], perDay, () => now);
const asha = new Member('m1', 'Asha'), ravi = new Member('m2', 'Ravi');

console.log(lib.borrow(asha, '978-1'));
console.log(lib.borrow(asha, '978-2'));
console.log(lib.borrow(asha, '978-1'));
console.log(lib.borrow(ravi, '978-2'));
console.log(lib.borrow(ravi, '978-1'));
now = 10 * DAY;
console.log(lib.giveBack(ravi, 'c2'));
now = 17 * DAY;
console.log(lib.giveBack(asha, 'c3'));
```

<sub>Run it: `npx tsx machine-coding-problems/examples/library-management-loans-fines.ts`</sub>

<details><summary><b>Pause and predict.</b> Then open for the real output.</summary>

```text
✓ Asha borrowed Designing Data-Intensive Apps (c1)
✓ Asha borrowed Clean Code (c3)
✗ Asha: loan limit reached
✗ Ravi: no free copy of 978-2
✓ Ravi borrowed Designing Data-Intensive Apps (c2)
✓ Ravi returned c2, fine ₹0
✓ Asha returned c3, fine ₹15
```
</details>

**Why:** The key modelling move is separating a **title** (`Book`, one ISBN) from its physical **copies**. A `Loan` links one copy to one member with a due date. The loan limit and fine rule are checked in one place; the fine rule is a `FinePolicy` so it can change without touching `Library`. Asha returned 3 days late: ₹15.

**Follow-ups:** reservations (a queue per title, notified when a copy comes back, which is Observer), search by title or author, and renewals.

**Say it in the interview:**
> I separate a title from its copies, track each loan with a due date, and keep the fine rule in its own policy class.

---

## 14. How to crack the 90-minute machine coding round

**Interview question:** "You have 90 minutes to build it. What's your plan?"

| Minutes | Do this |
|---|---|
| 0 to 10 | Read the prompt twice. Ask what's in scope, what "done" means, and whether storage can be in memory (it nearly always can). Write the requirements as a short list. |
| 10 to 20 | List the nouns (classes) and verbs (methods). Sketch the class diagram. Pick patterns only where the prompt predicts change. |
| 20 to 60 | Build the **core flow end to end** first, in memory, with no edge cases: one happy path that runs. |
| 60 to 75 | Add a demo script (`demo.ts`) that runs the main scenarios and prints results, like every example in this repo. |
| 75 to 85 | Edge cases and validation in priority order, plus a few unit tests. |
| 85 to 90 | Read your code once. Rename anything unclear. List what you'd add next as TODOs, out loud. |

**A folder layout that reads well:**

```text
src/
  models/        Seat.ts, Show.ts, Booking.ts       plain classes and types
  services/      BookingService.ts                  business rules
  repositories/  InMemorySeatRepo.ts                storage behind an interface
  strategies/    PricingStrategy.ts                 the parts that change
  errors.ts                                         typed errors
  demo.ts                                           the script you run for the interviewer
```

**What interviewers usually grade:** it runs; the core requirements work; classes have clear jobs; it's easy to extend in the way the prompt hinted; names are readable; edge cases are handled or named.

**Say it in the interview:**
> I build the core flow end to end first, demo it working, then add features and tests in priority order, and I keep storage in memory behind an interface so it's easy to swap.

---

[← Node.js concurrency and testing](../node-concurrency-and-testing/node-concurrency-and-testable-classes-interview-questions.md) · [Back to all LLD interview questions](../README.md)
