// Interview question: design a parking lot with bike, car and truck spots, tickets and hourly fees.

type VehicleType = 'BIKE' | 'CAR' | 'TRUCK';
const fits: Record<VehicleType, VehicleType[]> = { BIKE: ['BIKE', 'CAR'], CAR: ['CAR'], TRUCK: ['TRUCK'] }; // a bike may use a car spot

class Spot { occupiedBy?: string; constructor(readonly id: string, readonly type: VehicleType) {} }
class Ticket { constructor(readonly id: string, readonly plate: string, readonly spot: Spot, readonly inAt: number) {} }

interface FeePolicy { fee(type: VehicleType, hours: number): number }
const hourly: FeePolicy = {
  fee(type, hours) {
    const rate = { BIKE: 10, CAR: 30, TRUCK: 80 }[type];
    return Math.max(1, Math.ceil(hours)) * rate; // first hour always charged
  },
};

class ParkingLot {
  private tickets = new Map<string, Ticket>();
  private seq = 0;
  constructor(private spots: Spot[], private fees: FeePolicy, private clock: () => number) {}

  park(plate: string, type: VehicleType): Ticket {
    const spot = this.spots.find((s) => !s.occupiedBy && fits[type].includes(s.type));
    if (!spot) throw new Error(`No spot for ${type} ${plate}`);
    spot.occupiedBy = plate;
    const t = new Ticket(`T${++this.seq}`, plate, spot, this.clock());
    this.tickets.set(t.id, t);
    return t;
  }

  exit(ticketId: string, type: VehicleType): number {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('Invalid ticket');
    this.tickets.delete(ticketId);
    t.spot.occupiedBy = undefined;
    const hours = (this.clock() - t.inAt) / 3_600_000;
    return this.fees.fee(type, hours);
  }

  free(): string { return this.spots.filter((s) => !s.occupiedBy).map((s) => s.id).join(',') || 'none'; }
}

let now = 0;
const H = 3_600_000;
const lot = new ParkingLot([new Spot('B1', 'BIKE'), new Spot('C1', 'CAR'), new Spot('C2', 'CAR'), new Spot('T1', 'TRUCK')], hourly, () => now);

const car = lot.park('KA01AB1234', 'CAR');
const bike1 = lot.park('KA05X1', 'BIKE');
const bike2 = lot.park('KA05X2', 'BIKE'); // bike spot taken, so it uses a car spot
console.log(`car → ${car.spot.id}, bike1 → ${bike1.spot.id}, bike2 → ${bike2.spot.id} | free: ${lot.free()}`);
try { lot.park('KA09C9', 'CAR'); } catch (e) { console.log('✗', (e as Error).message); }

now = 2.5 * H;
console.log(`car exits after 2.5 h → ₹${lot.exit(car.id, 'CAR')} | free: ${lot.free()}`);
now = 2.5 * H + 10 * 60_000;
console.log(`bike1 exits → ₹${lot.exit(bike1.id, 'BIKE')}`);
