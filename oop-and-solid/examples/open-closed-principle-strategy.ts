// Interview question: the business adds a new discount every month.
// How do you add one without editing tested code?

// ✗ Every new rule edits this function
function discountIfElse(type: string, amount: number): number {
  if (type === 'festive') return amount * 0.8;
  if (type === 'student') return amount * 0.9;
  // a new 'first-order' rule means opening this function again
  return amount;
}
console.log('✗ if-else:', discountIfElse('student', 1000));

// ✓ Open for extension, closed for modification
interface DiscountRule {
  readonly code: string;
  apply(amount: number): number;
}
const festive: DiscountRule = { code: 'festive', apply: (a) => a * 0.8 };
const student: DiscountRule = { code: 'student', apply: (a) => a * 0.9 };

class Checkout {
  private rules = new Map<string, DiscountRule>();
  register(rule: DiscountRule) { this.rules.set(rule.code, rule); return this; }
  price(code: string, amount: number) {
    return this.rules.get(code)?.apply(amount) ?? amount;
  }
}

const checkout = new Checkout().register(festive).register(student);
console.log('✓ student:', checkout.price('student', 1000));

// New rule: a new object. Checkout is untouched.
checkout.register({ code: 'first-order', apply: (a) => Math.max(0, a - 150) });
console.log('✓ first-order:', checkout.price('first-order', 1000));
console.log('✓ unknown code:', checkout.price('nope', 1000));
