import { describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadSettings } from '../src/benchmark.ts';
import type { ServerContext } from '../src/context.ts';
import type { ConfigView } from '../src/protocol.ts';
import { ProviderKeyStore } from '../src/provider-keys.ts';
import { createConfigRoutes } from '../src/routes/config.ts';
import { ServerSettingsStore } from '../src/server-settings.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#server-settings]]
async function temporaryDataDir(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'farmbench-server-settings-'));
}

describe('server settings store', () => {
  test('defaults to the startup settings and reports the source', async () => {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const store = await ServerSettingsStore.open(dataDir, settings, {});
    expect(store.current().ollamaBaseUrl).toBe('http://127.0.0.1:11434');
    expect(store.view()).toEqual({
      ollamaBaseUrl: 'http://127.0.0.1:11434',
      ollamaBaseUrlSource: 'default',
      ollamaContextTokens: null,
      ollamaContextTokensSource: 'default',
    });
  });

  test('reports an environment-provided address as the source', async () => {
    const dataDir = await temporaryDataDir();
    const environment = {
      FARMBENCH_DATA_DIR: dataDir,
      FARMBENCH_OLLAMA_BASE_URL: 'http://box.local:11434',
    };
    const settings = loadSettings(environment);
    const store = await ServerSettingsStore.open(
      dataDir,
      settings,
      environment,
    );
    expect(store.view().ollamaBaseUrl).toBe('http://box.local:11434');
    expect(store.view().ollamaBaseUrlSource).toBe('environment');
  });

  test('persists a dashboard address owner-only and reloads it', async () => {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const store = await ServerSettingsStore.open(dataDir, settings, {});
    await store.setOllama({
      baseUrl: 'http://192.168.1.20:11434/',
      contextTokens: 4096,
    });
    expect(store.current().ollamaBaseUrl).toBe('http://192.168.1.20:11434');
    expect(store.view().ollamaBaseUrlSource).toBe('dashboard');
    const file = join(dataDir, 'server-settings.json');
    if (process.platform !== 'win32') {
      expect((await stat(file)).mode & 0o777).toBe(0o600);
    }
    expect(await readFile(file, 'utf8')).toContain('192.168.1.20');
    const reopened = await ServerSettingsStore.open(dataDir, settings, {});
    expect(reopened.current().ollamaBaseUrl).toBe('http://192.168.1.20:11434');
    expect(reopened.current().ollamaContextTokens).toBe(4096);
    expect(reopened.view().ollamaBaseUrlSource).toBe('dashboard');
  });

  test('reset drops the override so the server value applies again', async () => {
    const dataDir = await temporaryDataDir();
    const environment = {
      FARMBENCH_DATA_DIR: dataDir,
      FARMBENCH_OLLAMA_BASE_URL: 'http://box.local:11434',
      FARMBENCH_OLLAMA_CONTEXT_TOKENS: '16384',
    };
    const settings = loadSettings(environment);
    const store = await ServerSettingsStore.open(
      dataDir,
      settings,
      environment,
    );
    await store.setOllama({
      baseUrl: 'http://dashboard.local:11434',
      contextTokens: 65_536,
    });
    await store.setOllama({ contextTokens: null });
    expect(store.current().ollamaContextTokens).toBe(16_384);
    await store.resetOllama();
    expect(store.current().ollamaBaseUrl).toBe('http://box.local:11434');
    expect(store.current().ollamaContextTokens).toBe(16_384);
    expect(store.view().ollamaBaseUrlSource).toBe('environment');
    expect(store.view().ollamaContextTokensSource).toBe('environment');
  });

  test('rejects relative, credentialed, and query-bearing addresses', async () => {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const store = await ServerSettingsStore.open(dataDir, settings, {});
    for (const value of [
      '',
      'localhost:11434',
      'ftp://localhost',
      'http://user:secret@localhost:11434',
      'http://localhost:11434/?token=1',
      'http://localhost:11434/#frag',
      ' http://localhost:11434',
    ]) {
      await expect(store.setOllama({ baseUrl: value })).rejects.toThrow();
    }
    await expect(store.setOllama({ contextTokens: 0 })).rejects.toThrow();
    await expect(
      store.setOllama({ contextTokens: 1_000_001 }),
    ).rejects.toThrow();
    await expect(store.setOllama({})).rejects.toThrow();
  });

  test('overlays the saved address onto a child environment', async () => {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const store = await ServerSettingsStore.open(dataDir, settings, {});
    expect(store.applyToEnvironment({ PATH: '/bin' })).toEqual({
      PATH: '/bin',
    });
    await store.setOllama({
      baseUrl: 'http://saved.local:11434',
      contextTokens: 65_536,
    });
    expect(store.applyToEnvironment({ PATH: '/bin' })).toEqual({
      PATH: '/bin',
      FARMBENCH_OLLAMA_BASE_URL: 'http://saved.local:11434',
      FARMBENCH_OLLAMA_CONTEXT_TOKENS: '65536',
    });
  });

  test('rejects a corrupt persisted file instead of ignoring it', async () => {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const store = await ServerSettingsStore.open(dataDir, settings, {});
    await store.setOllama({ baseUrl: 'http://localhost:11434' });
    await writeFile(
      join(dataDir, 'server-settings.json'),
      '{"version":1,"settings":{"bogus":"x"}}',
    );
    await expect(
      ServerSettingsStore.open(dataDir, settings, {}),
    ).rejects.toThrow();
  });
});

describe('ollama settings routes', () => {
  async function routeApp() {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const providerKeys = await ProviderKeyStore.open(dataDir, {});
    const serverSettings = await ServerSettingsStore.open(
      dataDir,
      settings,
      {},
    );
    const app = createConfigRoutes({
      get settings() {
        return serverSettings.current();
      },
      providerKeys,
      serverSettings,
      version: '0.0.0-test',
    } as unknown as ServerContext);
    return { app, serverSettings };
  }

  test('saves and resets the address over HTTP', async () => {
    const { app } = await routeApp();
    const saved = await app.handle(
      new Request('http://localhost/api/config/ollama', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          baseUrl: 'http://10.0.0.5:11434',
          contextTokens: 32_768,
        }),
      }),
    );
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({
      data: {
        ollamaBaseUrl: 'http://10.0.0.5:11434',
        ollamaBaseUrlSource: 'dashboard',
        ollamaContextTokens: 32_768,
        ollamaContextTokensSource: 'dashboard',
      },
    });

    const config = await app.handle(new Request('http://localhost/api/config'));
    const body = (await config.json()) as { data: ConfigView };
    expect(body.data.ollamaBaseUrl).toBe('http://10.0.0.5:11434');
    expect(body.data.ollamaBaseUrlSource).toBe('dashboard');
    expect(body.data.ollamaContextTokens).toBe(32_768);
    expect(body.data.ollamaContextTokensSource).toBe('dashboard');

    const reset = await app.handle(
      new Request('http://localhost/api/config/ollama', { method: 'DELETE' }),
    );
    expect(reset.status).toBe(200);
    expect(await reset.json()).toMatchObject({
      data: {
        ollamaBaseUrl: 'http://127.0.0.1:11434',
        ollamaBaseUrlSource: 'default',
        ollamaContextTokens: null,
        ollamaContextTokensSource: 'default',
      },
    });
  });

  test('rejects a malformed address', async () => {
    const { app } = await routeApp();
    const response = await app.handle(
      new Request('http://localhost/api/config/ollama', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ baseUrl: 'not-a-url' }),
      }),
    );
    expect(response.status).toBe(400);
  });
});
