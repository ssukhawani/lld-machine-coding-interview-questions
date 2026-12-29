// Interview question: turn your LLD into a real Express module. Where does each class go?

import express, { type Request, type Response, type NextFunction } from 'express';
import request from 'supertest';

// Domain: plain classes, no Express, no database
class ValidationError extends Error { status = 400; }
type Task = { id: number; title: string; done: boolean };

// Repository: the only layer that knows how data is stored (Mongoose in real life)
class InMemoryTaskRepo {
  private rows: Task[] = []; private seq = 0;
  create(title: string) { const t = { id: ++this.seq, title, done: false }; this.rows.push(t); return t; }
  all() { return this.rows; }
}

// Service: business rules
class TaskService {
  constructor(private repo: InMemoryTaskRepo) {}
  add(title: unknown) {
    if (typeof title !== 'string' || title.trim().length < 3) throw new ValidationError('title must be 3+ characters');
    return this.repo.create(title.trim());
  }
  list() { return this.repo.all(); }
}

// Controller + routes: thin, only HTTP in and out
function taskRouter(service: TaskService) {
  const r = express.Router();
  r.get('/', (_req, res) => { res.json(service.list()); });
  r.post('/', (req, res) => { res.status(201).json(service.add(req.body?.title)); });
  return r;
}

// Wiring (the composition root) and one error handler for every route
const app = express();
app.use(express.json());
app.use('/tasks', taskRouter(new TaskService(new InMemoryTaskRepo())));
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  res.status(err.status ?? 500).json({ error: err.message });
});

const a = await request(app).post('/tasks').send({ title: 'Write LLD notes' });
console.log('POST /tasks       →', a.status, JSON.stringify(a.body));
const b = await request(app).post('/tasks').send({ title: 'x' });
console.log('POST /tasks (bad) →', b.status, JSON.stringify(b.body));
const c = await request(app).get('/tasks');
console.log('GET /tasks        →', c.status, JSON.stringify(c.body));
