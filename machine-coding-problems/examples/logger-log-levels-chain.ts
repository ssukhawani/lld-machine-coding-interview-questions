// Interview question: design a logger. INFO goes to the console, ERROR also goes to a file and a remote sink.
// Adding a Slack sink must not change the Logger class.

enum Level { DEBUG = 10, INFO = 20, WARN = 30, ERROR = 40 }

interface Sink { name: string; write(line: string): void }
const memory: Record<string, string[]> = { console: [], file: [], remote: [] };
const sink = (name: string): Sink => ({ name, write: (l) => memory[name].push(l) });

// Each handler decides: handle it, and/or pass it on (Chain of Responsibility)
abstract class LevelHandler {
  private next?: LevelHandler;
  constructor(protected min: Level, protected sinks: Sink[]) {}
  setNext(h: LevelHandler) { this.next = h; return h; }
  handle(level: Level, line: string) {
    if (level >= this.min) this.sinks.forEach((s) => s.write(line));
    this.next?.handle(level, line);
  }
}
class ConsoleHandler extends LevelHandler {}
class AlertHandler extends LevelHandler {}

class Logger {
  constructor(private chain: LevelHandler, private minLevel: Level, private clock = () => '12:00:00') {}
  private log(level: Level, msg: string) {
    if (level < this.minLevel) return; // cheap early exit
    this.chain.handle(level, `${this.clock()} [${Level[level]}] ${msg}`);
  }
  debug(m: string) { this.log(Level.DEBUG, m); }
  info(m: string) { this.log(Level.INFO, m); }
  warn(m: string) { this.log(Level.WARN, m); }
  error(m: string) { this.log(Level.ERROR, m); }
}

const chain = new ConsoleHandler(Level.INFO, [sink('console')]);
chain.setNext(new AlertHandler(Level.ERROR, [sink('file'), sink('remote')]));
const log = new Logger(chain, Level.INFO);

log.debug('cache warmed');      // below minLevel: dropped
log.info('server started on :3000');
log.warn('slow query 820ms');
log.error('payment webhook failed');

for (const [name, lines] of Object.entries(memory)) console.log(`${name.padEnd(7)} ${lines.length} →`, lines);
