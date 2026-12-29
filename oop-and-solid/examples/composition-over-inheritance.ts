// Interview question: "Now add a duck that can't fly." Inheritance or composition?

// ✗ Inheritance: every Bird can fly, so the new type breaks the contract
class Bird {
  fly() { return 'flap flap'; }
}
class RubberDuck extends Bird {
  override fly(): string { throw new Error('RubberDuck cannot fly'); }
}

try {
  const birds: Bird[] = [new Bird(), new RubberDuck()];
  for (const b of birds) console.log(b.constructor.name, '→', b.fly());
} catch (e) {
  console.log('✗', (e as Error).message);
}

// ✓ Composition: a bird HAS a way of flying, swapped in from outside
interface FlyBehaviour { fly(): string }
const wings: FlyBehaviour = { fly: () => 'flap flap' };
const noFlight: FlyBehaviour = { fly: () => 'stays on the water' };
const jetpack: FlyBehaviour = { fly: () => 'whoosh' };

class Duck {
  constructor(public name: string, private flight: FlyBehaviour) {}
  fly() { return `${this.name}: ${this.flight.fly()}`; }
  setFlight(f: FlyBehaviour) { this.flight = f; } // change behaviour at runtime
}

const ducks = [new Duck('Mallard', wings), new Duck('Rubber duck', noFlight)];
for (const d of ducks) console.log('✓', d.fly());

ducks[1].setFlight(jetpack);
console.log('✓', ducks[1].fly());
