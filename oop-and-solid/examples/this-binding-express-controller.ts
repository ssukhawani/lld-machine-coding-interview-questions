// Interview question: this controller works in a unit test but crashes as an Express route. Why?

class UserController {
  private greeting = 'Hello';
  getUser(req: { id: string }) {
    return `${this.greeting}, user ${req.id}`;
  }
  // ✓ an arrow function property keeps `this` bound to the instance
  getUserArrow = (req: { id: string }) => `${this.greeting}, user ${req.id}`;
}

const ctrl = new UserController();

// A tiny stand-in for Express: it stores the function and calls it later, on its own
type Handler = (req: { id: string }) => string;
let route: Handler;
const get = (_path: string, handler: Handler) => { route = handler; };
const dispatch = (req: { id: string }) => route(req); // called as a plain function, like Express does

console.log('direct call:', ctrl.getUser({ id: '42' }));

get('/users/:id', ctrl.getUser);                     // ✗ passes the method, loses `this`
try { console.log(dispatch({ id: '42' })); }
catch (e) { console.log('✗ as a route:', (e as Error).constructor.name, '-', (e as Error).message); }

get('/users/:id', ctrl.getUser.bind(ctrl));          // ✓ fix 1: bind
console.log('✓ bind:', dispatch({ id: '42' }));

get('/users/:id', (req) => ctrl.getUser(req));       // ✓ fix 2: wrap in an arrow
console.log('✓ wrapper:', dispatch({ id: '42' }));

get('/users/:id', ctrl.getUserArrow);                // ✓ fix 3: arrow property
console.log('✓ arrow property:', dispatch({ id: '42' }));
