// Interview question: how do you make a Singleton in Node, and why might a test hate it?

class DbClient {
  static created = 0;
  readonly id: number;
  constructor(public url: string) { this.id = ++DbClient.created; }
}

// Classic Singleton: a static getInstance
class Db {
  private static instance: DbClient | undefined;
  static get(): DbClient {
    return (Db.instance ??= new DbClient('mongodb://prod'));
  }
}
const a = Db.get(), b = Db.get();
console.log('same instance?', a === b, '| clients created:', DbClient.created);

// The Node way: a module is evaluated once and then cached,
// so `export const db = new DbClient(...)` is already a singleton.
// Simulated here with a tiny module cache:
const cache = new Map<string, unknown>();
function requireOnce<T>(name: string, factory: () => T): T {
  if (!cache.has(name)) cache.set(name, factory());
  return cache.get(name) as T;
}
const m1 = requireOnce('db', () => new DbClient('mongodb://prod'));
const m2 = requireOnce('db', () => new DbClient('mongodb://prod'));
console.log('module cache gives the same object?', m1 === m2, '| clients created:', DbClient.created);

// The testing problem: hidden global state. A test can't swap in a fake.
class UserService {
  count() { return `using client #${Db.get().id} at ${Db.get().url}`; }
}
console.log('✗ service is stuck with:', new UserService().count());

// ✓ Keep one shared instance, but inject it
class UserServiceDI {
  constructor(private db: Pick<DbClient, 'id' | 'url'>) {}
  count() { return `using client #${this.db.id} at ${this.db.url}`; }
}
console.log('✓ test passes a fake:', new UserServiceDI({ id: 0, url: 'memory://' }).count());
