// Interview question: Razorpay and Stripe have different APIs. How does checkout stay the same?

// Our own interface: amounts in rupees, one method
interface PaymentGateway { pay(orderId: string, rupees: number): { ok: boolean; ref: string } }

// Two third-party SDKs we can't change (simplified)
class RazorpaySdk {
  createOrder(opts: { amount: number; currency: 'INR'; receipt: string }) {
    return { id: `rzp_${opts.receipt}`, status: 'created', amount: opts.amount }; // paise
  }
}
class StripeSdk {
  paymentIntents = {
    create: (p: { amount: number; currency: string; metadata: { order: string } }) =>
      ({ id: `pi_${p.metadata.order}`, status: 'succeeded', amount: p.amount }), // cents-style units
  };
}

// Adapters translate our call into theirs
class RazorpayAdapter implements PaymentGateway {
  constructor(private sdk = new RazorpaySdk()) {}
  pay(orderId: string, rupees: number) {
    const r = this.sdk.createOrder({ amount: rupees * 100, currency: 'INR', receipt: orderId });
    return { ok: r.status === 'created', ref: `${r.id} (${r.amount} paise)` };
  }
}
class StripeAdapter implements PaymentGateway {
  constructor(private sdk = new StripeSdk()) {}
  pay(orderId: string, rupees: number) {
    const r = this.sdk.paymentIntents.create({ amount: rupees * 100, currency: 'inr', metadata: { order: orderId } });
    return { ok: r.status === 'succeeded', ref: r.id };
  }
}

// Checkout only knows PaymentGateway
function checkout(gateway: PaymentGateway, orderId: string, rupees: number) {
  const res = gateway.pay(orderId, rupees);
  return `${gateway.constructor.name}: ok=${res.ok} ref=${res.ref}`;
}
console.log(checkout(new RazorpayAdapter(), 'ord1', 499));
console.log(checkout(new StripeAdapter(), 'ord2', 499));
