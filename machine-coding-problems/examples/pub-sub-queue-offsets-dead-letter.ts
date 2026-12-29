// Interview question: design an in-memory pub-sub queue. A slow or failing subscriber must not block others.

type Msg = { id: number; body: string; attempts: number };

class Topic {
  log: Msg[] = [];          // append-only, never removed on read
  deadLetters: Msg[] = [];
  private seq = 0;
  publish(body: string) { this.log.push({ id: ++this.seq, body, attempts: 0 }); }
}

class Subscriber {
  offset = 0; // each subscriber tracks its own position in the log
  constructor(readonly name: string, private handler: (m: Msg) => void, private maxRetries = 3) {}

  poll(topic: Topic) {
    while (this.offset < topic.log.length) {
      const m = topic.log[this.offset];
      let tries = 0;
      for (;;) {
        try { this.handler(m); console.log(`  ${this.name} ✓ #${m.id} ${m.body}`); break; }
        catch {
          tries++;
          if (tries >= this.maxRetries) {
            topic.deadLetters.push({ ...m, attempts: tries });
            console.log(`  ${this.name} ✗ #${m.id} after ${tries} tries → dead-letter`);
            break;
          }
        }
      }
      this.offset++;
    }
  }
}

const orders = new Topic();
const email = new Subscriber('email    ', () => {});
const analytics = new Subscriber('analytics', (m) => { if (m.body.includes('bad')) throw new Error('parse error'); });

orders.publish('order 1 placed');
orders.publish('order 2 bad payload');
orders.publish('order 3 placed');

console.log('email polls:');     email.poll(orders);
console.log('analytics polls:'); analytics.poll(orders);
orders.publish('order 4 placed');
console.log('email polls again:'); email.poll(orders);
console.log(`offsets → email ${email.offset}, analytics ${analytics.offset} | dead letters: ${orders.deadLetters.map((m) => '#' + m.id).join(',')}`);
