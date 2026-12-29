// Interview question: two API servers book the last seat at the same time. How does MongoDB decide?
// This simulates findOneAndUpdate({ _id, version }, { $set, $inc: { version: 1 } }),
// which MongoDB applies atomically to one document.

type Seat = { _id: string; status: 'FREE' | 'BOOKED'; bookedBy?: string; version: number };
const seats = new Map<string, Seat>([['A1', { _id: 'A1', status: 'FREE', version: 0 }]]);

// atomic compare-and-set on one document, like MongoDB's single-document write
function findOneAndUpdate(filter: { _id: string; version: number }, set: Partial<Seat>): Seat | null {
  const doc = seats.get(filter._id);
  if (!doc || doc.version !== filter.version) return null; // someone changed it first
  const updated = { ...doc, ...set, version: doc.version + 1 };
  seats.set(doc._id, updated);
  return updated;
}

function book(seatId: string, user: string, versionSeen: number) {
  const res = findOneAndUpdate({ _id: seatId, version: versionSeen }, { status: 'BOOKED', bookedBy: user });
  return res ? `✓ ${user} booked ${seatId} (version now ${res.version})` : `✗ ${user}: seat changed, retry or show "taken"`;
}

// Both servers read the seat while it was FREE at version 0
const seenByServer1 = seats.get('A1')!.version;
const seenByServer2 = seats.get('A1')!.version;
console.log(book('A1', 'asha', seenByServer1));
console.log(book('A1', 'ravi', seenByServer2));
console.log('final:', JSON.stringify(seats.get('A1')));
