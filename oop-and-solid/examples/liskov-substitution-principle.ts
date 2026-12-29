// Interview question: is a Square a Rectangle? What does this print?

class Rectangle {
  constructor(protected w: number, protected h: number) {}
  setWidth(w: number) { this.w = w; }
  setHeight(h: number) { this.h = h; }
  area() { return this.w * this.h; }
}

class Square extends Rectangle {
  constructor(side: number) { super(side, side); }
  override setWidth(w: number) { this.w = w; this.h = w; }
  override setHeight(h: number) { this.w = h; this.h = h; }
}

// Code written for Rectangle, with a fair expectation
function stretch(r: Rectangle) {
  r.setWidth(5);
  r.setHeight(4);
  return r.area(); // a caller expects 5 x 4 = 20
}

console.log('Rectangle:', stretch(new Rectangle(1, 1)));
console.log('Square:   ', stretch(new Square(1)), '← surprise');

// ✓ Fix: don't promise what a subtype can't keep. Share only a read-only contract.
interface Shape { area(): number }
class Rect implements Shape { constructor(readonly w: number, readonly h: number) {} area() { return this.w * this.h; } }
class Sq implements Shape { constructor(readonly side: number) {} area() { return this.side ** 2; } }

const shapes: Shape[] = [new Rect(5, 4), new Sq(4)];
console.log('✓ areas:', shapes.map((s) => s.area()).join(', '));
