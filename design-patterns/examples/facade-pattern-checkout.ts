// Interview question: placing an order touches 4 services. What should the controller call?

class Inventory { reserve(sku: string) { console.log(`  inventory: reserved ${sku}`); return true; } release(sku: string) { console.log(`  inventory: released ${sku}`); } }
class Payments { charge(amount: number) { console.log(`  payments: charge ₹${amount}`); return amount < 5000; } }
class Shipping { schedule(sku: string) { console.log(`  shipping: pickup for ${sku}`); return 'AWB123'; } }
class Mailer { send(msg: string) { console.log(`  mailer: ${msg}`); } }

// The Facade: one simple method over a messy subsystem
class CheckoutFacade {
  constructor(private inv = new Inventory(), private pay = new Payments(), private ship = new Shipping(), private mail = new Mailer()) {}
  placeOrder(sku: string, amount: number): string {
    if (!this.inv.reserve(sku)) return 'out of stock';
    if (!this.pay.charge(amount)) { this.inv.release(sku); return 'payment failed'; }
    const awb = this.ship.schedule(sku);
    this.mail.send(`order for ${sku} confirmed, tracking ${awb}`);
    return `placed, tracking ${awb}`;
  }
}

const checkout = new CheckoutFacade();
console.log('order 1:'); console.log('→', checkout.placeOrder('SHOE-9', 2499));
console.log('order 2:'); console.log('→', checkout.placeOrder('TV-55', 54999));
