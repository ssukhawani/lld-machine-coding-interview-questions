// Interview question: design Snake and Ladder. The dice must be testable. Who wins this game?

interface Dice { roll(): number }

// A scripted dice for tests and demos (a real one would use Math.random)
class ScriptedDice implements Dice {
  private i = 0;
  constructor(private rolls: number[]) {}
  roll() { return this.rolls[this.i++ % this.rolls.length]; }
}

class Board {
  // the board is dumb: size and jumps only
  constructor(readonly size: number, private jumps: Map<number, number>) {}
  move(from: number, roll: number): { to: number; note: string } {
    const target = from + roll;
    if (target > this.size) return { to: from, note: 'overshoot, stays' }; // must land exactly
    const jump = this.jumps.get(target);
    if (jump === undefined) return { to: target, note: '' };
    return { to: jump, note: jump > target ? `ladder ${target}→${jump}` : `snake ${target}→${jump}` };
  }
}

class Game {
  private pos = new Map<string, number>();
  constructor(private board: Board, private dice: Dice, private players: string[]) {
    players.forEach((p) => this.pos.set(p, 0));
  }
  play(maxTurns = 100): string {
    for (let turn = 0; turn < maxTurns; turn++) {
      const p = this.players[turn % this.players.length];
      const roll = this.dice.roll();
      const { to, note } = this.board.move(this.pos.get(p)!, roll);
      this.pos.set(p, to);
      console.log(`${p} rolls ${roll} → ${to}${note ? ` (${note})` : ''}`);
      if (to === this.board.size) return `${p} wins`;
    }
    return 'no winner';
  }
}

const board = new Board(20, new Map([[3, 11], [6, 17], [14, 4], [19, 7]]));
const game = new Game(board, new ScriptedDice([3, 6, 5, 2, 4, 1, 3, 6]), ['Asha', 'Ravi']);
console.log(game.play());
