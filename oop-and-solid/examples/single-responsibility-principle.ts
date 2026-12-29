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
