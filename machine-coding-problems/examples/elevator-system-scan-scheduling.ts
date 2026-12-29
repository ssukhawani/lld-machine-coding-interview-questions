// Interview question: design an elevator. It's at floor 5 going up, with requests for 9, 4, 6 and 1.
// In what order does it stop? Then, which of two elevators takes a new call?

type Dir = 'UP' | 'DOWN' | 'IDLE';

interface SchedulingStrategy { order(current: number, dir: Dir, stops: number[]): number[] }

// SCAN (the "elevator algorithm"): keep going in the current direction, then sweep back
const scan: SchedulingStrategy = {
  order(cur, dir, stops) {
    const up = stops.filter((f) => f >= cur).sort((a, b) => a - b);
    const down = stops.filter((f) => f < cur).sort((a, b) => b - a);
    return dir === 'DOWN' ? [...down, ...up] : [...up, ...down];
  },
};
// Nearest first: greedy, can starve far floors
const nearest: SchedulingStrategy = {
  order(cur, _dir, stops) {
    const left = [...stops], out: number[] = [];
    let at = cur;
    while (left.length) {
      left.sort((a, b) => Math.abs(a - at) - Math.abs(b - at));
      at = left.shift()!; out.push(at);
    }
    return out;
  },
};

class Elevator {
  constructor(public id: string, public floor: number, public dir: Dir) {}
}

class Controller {
  constructor(private elevators: Elevator[]) {}
  // pick the car with the lowest cost: distance, plus a penalty if it's moving away
  assign(callFloor: number): Elevator {
    const cost = (e: Elevator) => {
      const d = Math.abs(e.floor - callFloor);
      const movingAway = (e.dir === 'UP' && callFloor < e.floor) || (e.dir === 'DOWN' && callFloor > e.floor);
      return d + (movingAway ? 20 : 0);
    };
    return [...this.elevators].sort((a, b) => cost(a) - cost(b))[0];
  }
}

const requests = [9, 4, 6, 1];
console.log('SCAN from 5 going up:   ', scan.order(5, 'UP', requests).join(' → '));
console.log('nearest-first from 5:   ', nearest.order(5, 'UP', requests).join(' → '));

const ctrl = new Controller([new Elevator('E1', 4, 'DOWN'), new Elevator('E2', 9, 'DOWN')]);
console.log('call at floor 7 goes to:', ctrl.assign(7).id, '(E1 is closer but moving away)');
console.log('call at floor 2 goes to:', ctrl.assign(2).id);
