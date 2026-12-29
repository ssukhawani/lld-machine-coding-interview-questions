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
