// Interview question: a signup passes through 4 checks. Each can stop it. How do you add a 5th?

type Req = { email: string; password: string; ip: string };
type Handler = (req: Req, next: () => string) => string;

// Each handler either stops the request or calls next(), like Express middleware
const rateLimit: Handler = (r, next) => (r.ip === '6.6.6.6' ? '✗ 429 too many requests' : next());
const emailFormat: Handler = (r, next) => (/^[^@\s]+@[^@\s]+\.\w+$/.test(r.email) ? next() : '✗ 400 bad email');
const passwordRule: Handler = (r, next) => (r.password.length >= 8 ? next() : '✗ 400 password too short');
const createUser: Handler = (r) => `✓ 201 created ${r.email}`;

function chain(...handlers: Handler[]) {
  return (req: Req) => {
    const run = (i: number): string => handlers[i](req, () => run(i + 1));
    return run(0);
  };
}

const signup = chain(rateLimit, emailFormat, passwordRule, createUser);

console.log(signup({ email: 'asha@x.com', password: 'supersecret', ip: '1.1.1.1' }));
console.log(signup({ email: 'asha@x.com', password: 'short', ip: '1.1.1.1' }));
console.log(signup({ email: 'not-an-email', password: 'supersecret', ip: '1.1.1.1' }));
console.log(signup({ email: 'asha@x.com', password: 'supersecret', ip: '6.6.6.6' }));
