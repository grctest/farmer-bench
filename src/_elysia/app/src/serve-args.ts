import { DEFAULT_OPERATOR_SESSION_IDLE_MS } from './auth/operator-sessions.ts';
import {
  DEFAULT_OPERATOR_TOKEN_TTL_SECONDS,
  MIN_OPERATOR_TOKEN_LENGTH,
} from './auth/token.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Serve command]]
export const SERVE_HELP = `farmbench serve [options]

Starts the local FarmBench dashboard and API.

Options:
  --port <n>        Port to listen on (default: 4310)
  --host <addr>     Interface to bind (default: 127.0.0.1)
  --data-dir <p>    Data directory (default: FarmBench settings)
  --token <value>   Require an operator token for /api (min ${MIN_OPERATOR_TOKEN_LENGTH} chars)
  --token-ttl <h>   Hours the printed exchange token stays valid (default: 168)
  --session-idle <h>
                    Hours of inactivity before a dashboard session expires
                    (default: 168)
  --secure-cookies  Mark the operator cookie Secure (HTTPS or TLS proxy)
  --no-open         Do not open a browser
  --api-only        Serve the API without the web build
  --dev             Allow the Astro dev-server origin
  --help            Show this help

Binding a non-loopback interface exposes farm data and seeds.
Provider keys and the Ollama address are managed in the dashboard or read
from the environment; keys are never sent to the browser.
`;

export interface ServeOptions {
  readonly port: number;
  readonly host: string;
  readonly dataDir?: string;
  readonly token?: string;
  readonly tokenTtlSeconds: number;
  readonly sessionIdleTimeoutSeconds: number;
  readonly secureCookies: boolean;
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
  let tokenTtlSeconds = DEFAULT_OPERATOR_TOKEN_TTL_SECONDS;
  let sessionIdleTimeoutSeconds = Math.floor(
    DEFAULT_OPERATOR_SESSION_IDLE_MS / 1_000,
  );
  let secureCookies = false;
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
      case '--token': {
        const value = takeValue();
        if (value.length < MIN_OPERATOR_TOKEN_LENGTH) {
          throw new RangeError(
            `--token must be at least ${MIN_OPERATOR_TOKEN_LENGTH} characters.`,
          );
        }
        token = value;
        break;
      }
      case '--token-ttl':
        tokenTtlSeconds = hoursToSeconds(takeValue(), '--token-ttl');
        break;
      case '--session-idle':
        sessionIdleTimeoutSeconds = hoursToSeconds(
          takeValue(),
          '--session-idle',
        );
        break;
      case '--secure-cookies':
        secureCookies = true;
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
    tokenTtlSeconds,
    sessionIdleTimeoutSeconds,
    secureCookies,
    ...(dataDir === undefined ? {} : { dataDir }),
    ...(token === undefined ? {} : { token }),
  };
}

/** Converts a whole number of hours to seconds with a one-year cap. */
function hoursToSeconds(value: string, flag: string): number {
  if (!/^[0-9]+$/.test(value)) {
    throw new TypeError(`${flag} must be a whole number of hours.`);
  }
  const hours = Number(value);
  if (!Number.isSafeInteger(hours) || hours < 1 || hours > 8_760) {
    throw new RangeError(`${flag} must be between 1 and 8760 hours.`);
  }
  return hours * 3_600;
}
