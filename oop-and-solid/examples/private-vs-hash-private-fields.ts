// Interview question: TypeScript `private` vs JavaScript `#private`. What can outside code see?

class Wallet {
  private balanceTs = 100; // checked by the TypeScript compiler only
  #balanceJs = 100;        // enforced by the JavaScript runtime
  get js() { return this.#balanceJs; }
}

const w = new Wallet();
// w.balanceTs;            // ✗ compile error: Property 'balanceTs' is private
console.log('bracket access to TS private:', (w as any)['balanceTs']);
console.log('Object.keys:', Object.keys(w));
console.log('JSON:', JSON.stringify(w));
console.log('#private via getter:', w.js);
console.log("'#balanceJs' in keys?", Object.keys(w).includes('#balanceJs'));
