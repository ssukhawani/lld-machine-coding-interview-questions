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
