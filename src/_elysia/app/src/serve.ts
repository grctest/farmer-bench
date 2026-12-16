import { constants } from 'node:fs';
import { access, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Elysia } from 'elysia';
import { createServerApp } from './app.ts';
import { signOperatorToken } from './auth/token.ts';
import {
  createLogger,
  loadCatalogBundle,
  loadSettings,
  VERSION,
} from './benchmark.ts';
import type { ServerContext } from './context.ts';
import { JobRunner } from './jobs/runner.ts';
import { repositoryRoot } from './paths.ts';
import { ProviderKeyStore } from './provider-keys.ts';
import { parseServeArgs, SERVE_HELP } from './serve-args.ts';
import { ServerSettingsStore } from './server-settings.ts';
import { type SessionContext, SessionManager } from './sessions/manager.ts';

// @lat: [[operator-dashboard#Operator dashboard#Server composition#Serve command]]
export type { ServeOptions } from './serve-args.ts';
export { parseServeArgs, SERVE_HELP, signOperatorToken };

export interface RunningServer {
  readonly url: string;
  readonly app: Elysia;
  stop(): Promise<void>;
}

function originFor(host: string, port: number): string {
  const formatted =
    host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
  return `http://${formatted}:${port}`;
}

function openBrowser(url: string): void {
  const command =
    process.platform === 'darwin'
      ? ['open', url]
      : process.platform === 'win32'
        ? ['cmd', '/c', 'start', '', url]
        : ['xdg-open', url];
  try {
    const proc = Bun.spawn(command, {
      stdout: 'ignore',
      stderr: 'ignore',
      stdin: 'ignore',
    });
    void proc.exited;
  } catch {
    // opening a browser is best effort
  }
}

export async function runServeCommand(
  args: readonly string[],
  environment: Record<string, string | undefined> = process.env,
): Promise<RunningServer | undefined> {
  const options = parseServeArgs(args);
  if (options.help) {
    process.stdout.write(SERVE_HELP);
    return undefined;
  }
  const loopbackHosts = new Set(['127.0.0.1', 'localhost', '::1']);
  if (!loopbackHosts.has(options.host) && options.token === undefined) {
    throw new Error('Binding a non-loopback interface requires --token.');
  }
  const env: Record<string, string | undefined> = { ...environment };
  if (options.dataDir !== undefined) {
    env['FARMBENCH_DATA_DIR'] = resolve(options.dataDir);
  }
  const settings = loadSettings(env);
  await mkdir(settings.dataDir, { recursive: true });
  await access(settings.dataDir, constants.W_OK);
  const providerKeys = await ProviderKeyStore.open(settings.dataDir, env);
  const serverSettings = await ServerSettingsStore.open(
    settings.dataDir,
    settings,
    env,
  );
  const currentSettings = () => serverSettings.current();

  const webDistDir = join(repositoryRoot, 'src/_astro/dist');
  if (!options.apiOnly) {
    try {
      await access(join(webDistDir, 'index.html'));
    } catch {
      throw new Error(
        `Web build missing at ${webDistDir}/index.html. Run the Astro build or pass --api-only.`,
      );
    }
  }

  const catalog = await loadCatalogBundle();
  const providerSecrets = providerKeys.secrets();
  const logger = createLogger({
    level: settings.logLevel,
    ...(providerSecrets.length === 0 ? {} : { secrets: providerSecrets }),
  });
  const jobs = new JobRunner({
    dataDir: settings.dataDir,
    maxConcurrent: 2,
    maxQueued: 8,
    environment: () =>
      serverSettings.applyToEnvironment(
        providerKeys.applyToEnvironment(process.env),
      ),
  });
  jobs.restore();
  const base: SessionContext = {
    get settings() {
      return currentSettings();
    },
    dataDir: settings.dataDir,
    catalog,
  };
  const sessions = new SessionManager({ context: base, maxSessions: 4 });
  await sessions.recover();
  const context: ServerContext = {
    get settings() {
      return currentSettings();
    },
    dataDir: settings.dataDir,
    catalog,
    providerKeys,
    serverSettings,
    jobs,
    sessions,
    logger,
    startedAt: Date.now(),
    version: VERSION,
    host: options.host,
    port: options.port,
    dev: options.dev,
    apiOnly: options.apiOnly,
    webDistDir,
    metrics: {
      sseClients: 0,
      sessions: sessions.list().length,
    },
  };
  const app = await createServerApp(context, {
    ...(options.token === undefined ? {} : { tokenSecret: options.token }),
    sessionIdleTimeoutMs: options.sessionIdleTimeoutSeconds * 1_000,
    secureCookies: options.secureCookies,
  });
  app.listen({ port: options.port, hostname: options.host });

  const baseUrl = originFor(options.host, options.port);
  const url =
    options.token === undefined
      ? `${baseUrl}/`
      : `${baseUrl}/#token=${await signOperatorToken(
          options.token,
          options.tokenTtlSeconds,
        )}`;
  process.stdout.write(`FarmBench dashboard listening at ${baseUrl}\n`);
  if (options.token !== undefined) {
    process.stdout.write(`Open with token: ${url}\n`);
  }
  if (!options.noOpen && !options.apiOnly) openBrowser(url);

  let stopping = false;
  const stop = async (): Promise<void> => {
    if (stopping) return;
    stopping = true;
    jobs.shutdown();
    await app.stop();
  };
  const onSignal = () => {
    if (stopping) process.exit(1);
    void stop().then(() => process.exit(0));
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  return { url: baseUrl, app, stop };
}
