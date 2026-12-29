// Interview question: Decorator vs Proxy. Both wrap an object with the same interface. What's the difference?

interface ProductApi { getPrice(id: string): number }

class RealProductApi implements ProductApi {
  calls = 0;
  getPrice(id: string) { this.calls++; return id.length * 100; } // pretend this is a slow HTTP call
}

// Decorator: ADDS behaviour (logging) and always calls through
class LoggingDecorator implements ProductApi {
  constructor(private inner: ProductApi) {}
  getPrice(id: string) {
    const price = this.inner.getPrice(id);
    console.log(`  [log] getPrice(${id}) = ${price}`);
    return price;
  }
}

// Proxy: CONTROLS access (caching + a permission check), may not call through
class CachingProxy implements ProductApi {
  private cache = new Map<string, number>();
  constructor(private inner: ProductApi, private role: 'user' | 'banned') {}
  getPrice(id: string) {
    if (this.role === 'banned') throw new Error('access denied');
    if (!this.cache.has(id)) this.cache.set(id, this.inner.getPrice(id));
    return this.cache.get(id)!;
  }
}

const real = new RealProductApi();
const api: ProductApi = new CachingProxy(new LoggingDecorator(real), 'user');

console.log('first call:');  api.getPrice('shoe');
console.log('second call:'); api.getPrice('shoe');
console.log('real API calls:', real.calls);

try { new CachingProxy(real, 'banned').getPrice('shoe'); }
catch (e) { console.log('banned user:', (e as Error).message); }
