// Interview question: how would you unit test OrderService without sending real emails?

// ✗ High-level code creates its own low-level dependency
class SmtpMailer { send(to: string, body: string) { return `SMTP → ${to}: ${body}`; } }
class OrderServiceTight {
  private mailer = new SmtpMailer(); // hard-wired: a test would send a real email
  place(email: string) { return this.mailer.send(email, 'Order placed'); }
}
console.log('✗', new OrderServiceTight().place('a@x.com'));

// ✓ Both depend on an abstraction; the concrete piece is injected
interface Notifier { send(to: string, body: string): string }

class OrderService {
  constructor(private notifier: Notifier) {}
  place(email: string) { return this.notifier.send(email, 'Order placed'); }
}

// production wiring
const prod = new OrderService(new SmtpMailer());
console.log('✓ prod:', prod.place('a@x.com'));

// test wiring: a fake that records calls
class FakeNotifier implements Notifier {
  sent: string[] = [];
  send(to: string, body: string) { this.sent.push(`${to}|${body}`); return 'fake'; }
}
const fake = new FakeNotifier();
new OrderService(fake).place('test@x.com');
console.log('✓ test saw:', fake.sent);
