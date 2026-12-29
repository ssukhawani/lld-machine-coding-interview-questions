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
