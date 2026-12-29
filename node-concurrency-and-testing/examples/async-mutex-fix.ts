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
