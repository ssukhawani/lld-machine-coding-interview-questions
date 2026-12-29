// Interview question: a booking has 2 required parts and 4 optional ones. How do you build it safely?

class Booking {
  private constructor(
    readonly showId: string,
    readonly seats: string[],
    readonly coupon?: string,
    readonly snacks: string[] = [],
    readonly email?: string,
  ) {}

  static builder() { return new BookingBuilder(); }
  static _create(b: BookingBuilder) {
    return new Booking(b.showId!, b.seats, b.coupon, b.snacks, b.email);
  }
}

class BookingBuilder {
  showId?: string; seats: string[] = []; coupon?: string; snacks: string[] = []; email?: string;
  forShow(id: string) { this.showId = id; return this; }
  seat(s: string) { this.seats.push(s); return this; }
  withCoupon(c: string) { this.coupon = c; return this; }
  addSnack(s: string) { this.snacks.push(s); return this; }
  notify(email: string) { this.email = email; return this; }

  build(): Booking {
    const missing: string[] = [];
    if (!this.showId) missing.push('show');
    if (this.seats.length === 0) missing.push('at least one seat');
    if (this.seats.length > 10) missing.push('max 10 seats');
    if (missing.length) throw new Error(`Cannot build booking: ${missing.join(', ')}`);
    return Booking._create(this);
  }
}

const ok = Booking.builder().forShow('show-7').seat('A1').seat('A2').addSnack('popcorn').build();
console.log('✓', JSON.stringify(ok));

try { Booking.builder().addSnack('nachos').build(); }
catch (e) { console.log('✗', (e as Error).message); }
