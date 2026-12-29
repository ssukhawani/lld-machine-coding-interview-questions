// Interview question: design a library system. A member can borrow 2 books, fines are ₹5 a day late.

const DAY = 86_400_000;

class Book { constructor(readonly isbn: string, readonly title: string) {} }
class Copy { onLoan = false; constructor(readonly id: string, readonly book: Book) {} } // a title has many copies
class Member { loans: Loan[] = []; constructor(readonly id: string, readonly name: string) {} }
class Loan { returnedAt?: number; constructor(readonly copy: Copy, readonly member: Member, readonly due: number) {} }

interface FinePolicy { fine(due: number, returned: number): number }
const perDay: FinePolicy = { fine: (due, ret) => Math.max(0, Math.ceil((ret - due) / DAY)) * 5 };

class Library {
  constructor(private copies: Copy[], private fines: FinePolicy, private clock: () => number, private maxLoans = 2) {}

  borrow(m: Member, isbn: string): string {
    if (m.loans.filter((l) => !l.returnedAt).length >= this.maxLoans) return `✗ ${m.name}: loan limit reached`;
    const copy = this.copies.find((c) => c.book.isbn === isbn && !c.onLoan);
    if (!copy) return `✗ ${m.name}: no free copy of ${isbn}`;
    copy.onLoan = true;
    m.loans.push(new Loan(copy, m, this.clock() + 14 * DAY));
    return `✓ ${m.name} borrowed ${copy.book.title} (${copy.id})`;
  }

  giveBack(m: Member, copyId: string): string {
    const loan = m.loans.find((l) => l.copy.id === copyId && !l.returnedAt);
    if (!loan) return '✗ no such loan';
    loan.returnedAt = this.clock();
    loan.copy.onLoan = false;
    return `✓ ${m.name} returned ${copyId}, fine ₹${this.fines.fine(loan.due, loan.returnedAt)}`;
  }
}

let now = 0;
const ddia = new Book('978-1', 'Designing Data-Intensive Apps');
const clean = new Book('978-2', 'Clean Code');
const lib = new Library([new Copy('c1', ddia), new Copy('c2', ddia), new Copy('c3', clean)], perDay, () => now);
const asha = new Member('m1', 'Asha'), ravi = new Member('m2', 'Ravi');

console.log(lib.borrow(asha, '978-1'));
console.log(lib.borrow(asha, '978-2'));
console.log(lib.borrow(asha, '978-1'));
console.log(lib.borrow(ravi, '978-2'));
console.log(lib.borrow(ravi, '978-1'));
now = 10 * DAY;
console.log(lib.giveBack(ravi, 'c2'));
now = 17 * DAY;
console.log(lib.giveBack(asha, 'c3'));
