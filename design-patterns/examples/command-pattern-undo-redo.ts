// Interview question: add undo and redo to a text editor. What does the document say at each step?

interface Command { execute(): void; undo(): void }

class Doc { text = ''; }

class Append implements Command {
  constructor(private doc: Doc, private s: string) {}
  execute() { this.doc.text += this.s; }
  undo() { this.doc.text = this.doc.text.slice(0, -this.s.length); }
}

class Editor {
  private done: Command[] = [];
  private undone: Command[] = [];
  constructor(readonly doc: Doc) {}
  run(c: Command) { c.execute(); this.done.push(c); this.undone = []; } // a new action clears redo
  undo() { const c = this.done.pop(); if (c) { c.undo(); this.undone.push(c); } }
  redo() { const c = this.undone.pop(); if (c) { c.execute(); this.done.push(c); } }
  show(step: string) { console.log(step.padEnd(16), JSON.stringify(this.doc.text)); }
}

const ed = new Editor(new Doc());
ed.run(new Append(ed.doc, 'Hello')); ed.show('append Hello');
ed.run(new Append(ed.doc, ' World')); ed.show('append World');
ed.undo(); ed.show('undo');
ed.redo(); ed.show('redo');
ed.undo(); ed.show('undo');
ed.run(new Append(ed.doc, '!')); ed.show('append !');
ed.redo(); ed.show('redo (nothing)');
