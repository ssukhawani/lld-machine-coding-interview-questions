// Interview question: the caller has a channel name from the request. Who decides which class to build?

interface Notifier { send(to: string, msg: string): string }
class EmailNotifier implements Notifier { send(to: string, m: string) { return `email to ${to}: ${m}`; } }
class SmsNotifier implements Notifier { send(to: string, m: string) { return `sms to ${to}: ${m}`; } }
class PushNotifier implements Notifier { send(to: string, m: string) { return `push to ${to}: ${m}`; } }

type Channel = 'email' | 'sms' | 'push';

// Simple Factory: one place knows the concrete classes
const registry: Record<Channel, () => Notifier> = {
  email: () => new EmailNotifier(),
  sms: () => new SmsNotifier(),
  push: () => new PushNotifier(),
};

function createNotifier(channel: string): Notifier {
  const make = registry[channel as Channel];
  if (!make) throw new Error(`Unknown channel: ${channel}`);
  return make();
}

// Callers only see the interface
for (const ch of ['email', 'sms', 'push']) {
  console.log(createNotifier(ch).send('u42', 'Your order shipped'));
}
try { createNotifier('pigeon'); } catch (e) { console.log('✗', (e as Error).message); }
