// Interview question: why is this interface a problem for the read-only report service?

// ✗ One fat interface forces every class to implement everything
interface UserRepoFat {
  findById(id: string): { id: string } | undefined;
  save(u: { id: string }): void;
  delete(id: string): void;
  exportCsv(): string;
}
class ReportServiceFat implements UserRepoFat {
  findById(id: string) { return { id }; }
  save(): void { throw new Error('not supported'); }   // forced, and a trap
  delete(): void { throw new Error('not supported'); } // forced, and a trap
  exportCsv() { return 'id\nu1'; }
}
try { new ReportServiceFat().delete(); } catch (e) { console.log('✗', (e as Error).message); }

// ✓ Small interfaces, combined only where needed
interface Reader { findById(id: string): { id: string } | undefined }
interface Writer { save(u: { id: string }): void; delete(id: string): void }
interface Exporter { exportCsv(): string }

class MemoryUserRepo implements Reader, Writer {
  private rows = new Map<string, { id: string }>();
  findById(id: string) { return this.rows.get(id); }
  save(u: { id: string }) { this.rows.set(u.id, u); }
  delete(id: string) { this.rows.delete(id); }
}
class CsvReport implements Exporter {
  constructor(private users: Reader) {} // depends only on what it uses
  exportCsv() { return `id\n${this.users.findById('u1')?.id ?? '-'}`; }
}

const repo = new MemoryUserRepo();
repo.save({ id: 'u1' });
console.log('✓', JSON.stringify(new CsvReport(repo).exportCsv()));
