// Interview question (BookMyShow LLD): two users click seat A2 at the same moment.
// How do you hold seats, expire holds, and confirm only after payment?

type SeatState = { status: 'FREE' } | { status: 'HELD'; by: string; until: number } | { status: 'BOOKED'; by: string };

class Show {
  seats = new Map<string, SeatState>();
  constructor(readonly id: string, seatIds: string[]) { seatIds.forEach((s) => this.seats.set(s, { status: 'FREE' })); }
}

class BookingService {
  constructor(private show: Show, private clock: () => number, private holdMs = 5 * 60_000) {}

  private isFree(id: string) {
    const s = this.show.seats.get(id);
    if (!s) return false;
    if (s.status === 'FREE') return true;
    return s.status === 'HELD' && s.until <= this.clock(); // an expired hold counts as free
  }

  // all-or-nothing hold. This check-and-set runs with no await inside, so nothing can interleave
  // in one Node process. Across servers, do the same with one atomic DB update per seat.
  hold(user: string, seatIds: string[]): string {
    const taken = seatIds.filter((id) => !this.isFree(id));
    if (taken.length) return `✗ ${user}: ${taken.join(',')} not available`;
    seatIds.forEach((id) => this.show.seats.set(id, { status: 'HELD', by: user, until: this.clock() + this.holdMs }));
    return `✓ ${user} holds ${seatIds.join(',')} for 5 min`;
  }

  confirm(user: string, seatIds: string[], paymentOk: boolean): string {
    const valid = seatIds.every((id) => {
      const s = this.show.seats.get(id)!;
      return s.status === 'HELD' && s.by === user && s.until > this.clock();
    });
    if (!valid) return `✗ ${user}: hold expired or not yours, payment not taken`;
    if (!paymentOk) { seatIds.forEach((id) => this.show.seats.set(id, { status: 'FREE' })); return `✗ ${user}: payment failed, seats released`; }
    seatIds.forEach((id) => this.show.seats.set(id, { status: 'BOOKED', by: user }));
    return `✓ ${user} booked ${seatIds.join(',')}`;
  }

  map() { return [...this.show.seats].map(([id, s]) => `${id}:${this.isFree(id) ? 'FREE' : s.status}`).join(' '); }
}

let now = 0;
const svc = new BookingService(new Show('avatar-7pm', ['A1', 'A2', 'A3']), () => now);

console.log(svc.hold('asha', ['A1', 'A2']));
console.log(svc.hold('ravi', ['A2', 'A3']));   // A2 is held, so nothing is held for ravi
console.log(svc.hold('ravi', ['A3']));
console.log(svc.map());

now = 6 * 60_000;                               // asha took 6 minutes to pay
console.log(svc.confirm('asha', ['A1', 'A2'], true));
console.log(svc.hold('meera', ['A1']));         // the expired hold is free again
console.log(svc.confirm('meera', ['A1'], true));
console.log(svc.map());
