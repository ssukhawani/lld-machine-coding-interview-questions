// Interview question: delivery fee depends on distance, surge and membership. Where does that logic live?

type Order = { km: number; surge: boolean; member: boolean };
type PricingStrategy = (o: Order) => number; // in TypeScript a strategy can be a plain function

const flat: PricingStrategy = () => 40;
const perKm: PricingStrategy = (o) => 20 + o.km * 8;
const surgeAware: PricingStrategy = (o) => perKm(o) * (o.surge ? 1.5 : 1);
const member: PricingStrategy = (o) => (o.member ? 0 : surgeAware(o));

class DeliveryFeeCalculator {
  constructor(private strategy: PricingStrategy) {}
  setStrategy(s: PricingStrategy) { this.strategy = s; } // swap at runtime
  fee(o: Order) { return Math.round(this.strategy(o)); }
}

const order: Order = { km: 5, surge: true, member: false };
const calc = new DeliveryFeeCalculator(flat);
const strategies: [string, PricingStrategy][] = [['flat', flat], ['perKm', perKm], ['surgeAware', surgeAware], ['member', member]];
for (const [name, s] of strategies) {
  calc.setStrategy(s);
  console.log(name.padEnd(10), '→ ₹' + calc.fee(order));
}
console.log('member order →  ₹' + calc.fee({ ...order, member: true }));
