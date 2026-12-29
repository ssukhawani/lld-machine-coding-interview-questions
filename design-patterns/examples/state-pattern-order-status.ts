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
