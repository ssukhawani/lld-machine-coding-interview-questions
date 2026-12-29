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
