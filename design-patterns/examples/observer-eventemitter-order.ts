// Interview question: an order is placed and 3 things must react. In what order does this print?

import { EventEmitter } from 'node:events';

class OrderEvents extends EventEmitter {}
const events = new OrderEvents();

const sendEmail = (id: string) => console.log(`  email sent for ${id}`);
events.on('order:placed', sendEmail);
events.on('order:placed', (id: string) => console.log(`  stock reserved for ${id}`));
events.once('order:placed', (id: string) => console.log(`  first-order coupon for ${id} (once)`));

console.log('before emit');
events.emit('order:placed', 'ord-1');
console.log('after emit');

console.log('second order:');
events.emit('order:placed', 'ord-2');

events.off('order:placed', sendEmail); // unsubscribe, or listeners leak
console.log('listeners left:', events.listenerCount('order:placed'));

// A throwing listener stops the ones after it, and the error reaches the caller
events.on('order:placed', () => { throw new Error('analytics down'); });
events.on('order:placed', () => console.log('  never runs'));
try { events.emit('order:placed', 'ord-3'); }
catch (e) { console.log('emit threw:', (e as Error).message); }
