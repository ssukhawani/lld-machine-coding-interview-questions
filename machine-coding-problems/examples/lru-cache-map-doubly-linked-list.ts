// Interview question: design an LRU cache where get and put are both O(1).
// Capacity 3. Put A, B, C. Get A. Put D. Which key is gone?

class Node<K, V> {
  prev: Node<K, V> | null = null;
  next: Node<K, V> | null = null;
  constructor(public key: K, public value: V) {}
}

export class LRUCache<K, V> {
  private map = new Map<K, Node<K, V>>();
  private head = new Node<K, V>(null!, null!); // dummy: most recent side
  private tail = new Node<K, V>(null!, null!); // dummy: least recent side
  constructor(private capacity: number) {
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.unlink(node);
    this.addFront(node); // a read makes it the most recent
    return node.value;
  }

  put(key: K, value: V): void {
    const existing = this.map.get(key);
    if (existing) { existing.value = value; this.unlink(existing); this.addFront(existing); return; }
    const fresh = new Node(key, value);
    this.map.set(key, fresh);
    this.addFront(fresh);
    if (this.map.size > this.capacity) {
      const lru = this.tail.prev!; // the node just before the tail
      this.unlink(lru);
      this.map.delete(lru.key);
      console.log(`  evicted ${String(lru.key)}`);
    }
  }

  keys(): K[] { // most recent first
    const out: K[] = [];
    for (let n = this.head.next; n && n !== this.tail; n = n.next) out.push(n.key);
    return out;
  }

  private unlink(n: Node<K, V>) { n.prev!.next = n.next; n.next!.prev = n.prev; }
  private addFront(n: Node<K, V>) {
    n.next = this.head.next; n.prev = this.head;
    this.head.next!.prev = n; this.head.next = n;
  }
}

const cache = new LRUCache<string, number>(3);
cache.put('A', 1); cache.put('B', 2); cache.put('C', 3);
console.log('after A, B, C:', cache.keys().join(' '));
console.log('get A →', cache.get('A'), '| order:', cache.keys().join(' '));
cache.put('D', 4);
console.log('after put D:', cache.keys().join(' '));
console.log('get B →', cache.get('B'));
cache.put('C', 30);
console.log('update C:', cache.keys().join(' '), '| C =', cache.get('C'));
