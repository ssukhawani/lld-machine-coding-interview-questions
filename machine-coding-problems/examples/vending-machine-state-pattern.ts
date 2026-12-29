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
