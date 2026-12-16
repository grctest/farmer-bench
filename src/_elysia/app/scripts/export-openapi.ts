import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createServerApp } from '../src/app.ts';
import { loadSettings, VERSION } from '../src/benchmark.ts';
import type { ServerContext } from '../src/context.ts';
import { repositoryRoot } from '../src/paths.ts';

/*
 * Builds the dashboard app without listening and writes the OpenAPI JSON the
 * plugin serves at /api/openapi/json. The spec is derived from the assembled
 * Elysia routes, so the real app is used; only the services behind the routes
 * are stubbed. We request nothing but the spec route, so the stubs are never
 * called - they exist so the route factories can close over a ServerContext.
 */
const dataDir = join(tmpdir(), 'farmbench-openapi-export');
const context = {
  settings: loadSettings({ FARMBENCH_DATA_DIR: dataDir }),
  dataDir,
  providerKeys: {
    views: () => ({}),
    settingsFor: (settings: unknown) => settings,
  },
  catalog: { hash: 'openapi-export' },
  jobs: {},
  sessions: {},
  logger: { log: () => undefined },
  startedAt: Date.now(),
  version: VERSION,
  host: '127.0.0.1',
  port: 4310,
  dev: false,
  apiOnly: true,
  webDistDir: join(repositoryRoot, 'src/_astro/dist'),
  metrics: { sseClients: 0, sessions: 0 },
} as unknown as ServerContext;

const app = await createServerApp(context);
const response = await app.handle(
  new Request('http://127.0.0.1:4310/api/openapi/json', {
    headers: { host: '127.0.0.1:4310' },
  }),
);
if (!response.ok) {
  throw new Error(`OpenAPI request failed with status ${response.status}`);
}
const spec = (await response.json()) as { paths?: Record<string, unknown> };
const outputPath = join(repositoryRoot, 'src/_astro/src/api/openapi.json');
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(spec, null, 2)}\n`);
process.stdout.write(
  `Wrote ${Object.keys(spec.paths ?? {}).length} OpenAPI paths to ${outputPath}\n`,
);
