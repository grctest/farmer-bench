// @lat: [[operator-dashboard#Server composition#Serve command]]
export const SERVE_HELP = `farmbench serve [options]

Starts the local FarmBench dashboard and API.

Options:
  --port <n>        Port to listen on (default: 4310)
  --host <addr>     Interface to bind (default: 127.0.0.1)
  --data-dir <p>    Data directory (default: FarmBench settings)
  --token <value>   Require a signed bearer token for /api
  --no-open         Do not open a browser
  --api-only        Serve the API without the web build
  --dev             Allow the Astro dev-server origin
  --help            Show this help

Binding a non-loopback interface exposes farm data and seeds.
Provider keys are read from the environment and are never sent to the browser.
`;

export interface ServeOptions {
  readonly port: number;
  readonly host: string;
  readonly dataDir?: string;
  readonly token?: string;
  readonly noOpen: boolean;
  readonly apiOnly: boolean;
  readonly dev: boolean;
  readonly help: boolean;
}

export function parseServeArgs(args: readonly string[]): ServeOptions {
  let port = 4310;
  let host = '127.0.0.1';
  let dataDir: string | undefined;
  let token: string | undefined;
  let noOpen = false;
  let apiOnly = false;
  let dev = false;
  let help = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === undefined) break;
    const takeValue = (): string => {
      const value = args[index + 1];
      if (value === undefined || value.startsWith('--') || value.length === 0) {
        throw new TypeError(`${arg} requires a value.`);
      }
      index += 1;
      return value;
    };
    switch (arg) {
      case '--port': {
        const raw = takeValue();
        if (!/^[0-9]+$/.test(raw)) {
          throw new TypeError('--port must be an integer.');
        }
        port = Number(raw);
        if (!Number.isSafeInteger(port) || port < 1 || port > 65_535) {
          throw new RangeError('--port must be between 1 and 65535.');
        }
        break;
      }
      case '--host':
        host = takeValue();
        break;
      case '--data-dir':
        dataDir = takeValue();
        break;
      case '--token':
        token = takeValue();
        break;
      case '--no-open':
        noOpen = true;
        break;
      case '--api-only':
        apiOnly = true;
        break;
      case '--dev':
        dev = true;
        break;
      case '--help':
      case '-h':
        help = true;
        break;
      default:
        throw new TypeError(`Unknown serve option: ${arg}`);
    }
  }
  return {
    port,
    host,
    noOpen,
    apiOnly,
    dev,
    help,
    ...(dataDir === undefined ? {} : { dataDir }),
    ...(token === undefined ? {} : { token }),
  };
}
