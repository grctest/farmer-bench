import { describe, expect, test } from 'bun:test';
import { access, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadSettings } from '../src/benchmark.ts';
import type { ServerContext } from '../src/context.ts';
import type { ProviderKeysView } from '../src/protocol.ts';
import { ProviderKeyStore } from '../src/provider-keys.ts';
import { createConfigRoutes } from '../src/routes/config.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#provider-keys]]
async function temporaryDataDir(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'farmbench-provider-keys-'));
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

describe('provider key store', () => {
  test('seeds from the environment without persisting anything', async () => {
    const dataDir = await temporaryDataDir();
    const store = await ProviderKeyStore.open(dataDir, {
      OPENROUTER_API_KEY: 'sk-env-secret-1234',
    });
    expect(store.get('openrouter')).toBe('sk-env-secret-1234');
    expect(store.view('openrouter')).toEqual({
      configured: true,
      masked: '****1234',
      source: 'environment',
    });
    expect(await exists(join(dataDir, 'provider-keys.json'))).toBe(false);
  });

  test('persists dashboard keys owner-only and never exposes the full value', async () => {
    const dataDir = await temporaryDataDir();
    const store = await ProviderKeyStore.open(dataDir, {});
    await store.set('openrouter', 'sk-live-secret-abcd');
    const file = join(dataDir, 'provider-keys.json');
    if (process.platform !== 'win32') {
      expect((await stat(file)).mode & 0o777).toBe(0o600);
    }
    expect(await readFile(file, 'utf8')).toContain('sk-live-secret-abcd');
    const view = store.view('openrouter');
    expect(view.masked).toBe('****abcd');
    expect(JSON.stringify(view)).not.toContain('sk-live-secret-abcd');
    const reopened = await ProviderKeyStore.open(dataDir, {});
    expect(reopened.get('openrouter')).toBe('sk-live-secret-abcd');
    expect(reopened.view('openrouter').source).toBe('dashboard');
  });

  test('deleting removes the key and shadows the environment across restarts', async () => {
    const dataDir = await temporaryDataDir();
    const environment = { OPENROUTER_API_KEY: 'sk-env-secret-1234' };
    const store = await ProviderKeyStore.open(dataDir, environment);
    await store.remove('openrouter');
    expect(store.get('openrouter')).toBeUndefined();
    expect(store.view('openrouter')).toEqual({
      configured: false,
      masked: null,
      source: null,
    });
    expect(store.applyToEnvironment(environment)).not.toHaveProperty(
      'OPENROUTER_API_KEY',
    );
    const reopened = await ProviderKeyStore.open(dataDir, environment);
    expect(reopened.get('openrouter')).toBeUndefined();
    const persisted = JSON.parse(
      await readFile(join(dataDir, 'provider-keys.json'), 'utf8'),
    ) as {
      removed: string[];
    };
    expect(persisted.removed).toEqual(['openrouter']);
  });

  test('keeps the redaction list live for runtime additions', async () => {
    const dataDir = await temporaryDataDir();
    const store = await ProviderKeyStore.open(dataDir, {});
    const secrets = store.secrets();
    await store.set('openrouter', 'sk-added-later');
    expect(secrets).toContain('sk-added-later');
  });

  test('projects current keys into settings and drops deleted ones', async () => {
    const dataDir = await temporaryDataDir();
    const environment = {
      FARMBENCH_DATA_DIR: dataDir,
      OPENROUTER_API_KEY: 'sk-env-secret-1234',
    };
    const store = await ProviderKeyStore.open(dataDir, environment);
    const settings = loadSettings(environment);
    await store.set('openrouter', 'sk-dashboard-secret');
    expect(store.settingsFor(settings).openRouterApiKey).toBe(
      'sk-dashboard-secret',
    );
    await store.remove('openrouter');
    expect(store.settingsFor(settings)).not.toHaveProperty('openRouterApiKey');
  });

  test('rejects empty, padded, and overlong keys', async () => {
    const dataDir = await temporaryDataDir();
    const store = await ProviderKeyStore.open(dataDir, {});
    await expect(store.set('openrouter', '')).rejects.toThrow();
    await expect(store.set('openrouter', ' padded ')).rejects.toThrow();
    await expect(store.set('openrouter', 'x'.repeat(4_097))).rejects.toThrow();
  });

  test('rejects a corrupt persisted file instead of ignoring it', async () => {
    const dataDir = await temporaryDataDir();
    const store = await ProviderKeyStore.open(dataDir, {});
    await store.set('opencode', 'oc-secret-9876');
    const file = join(dataDir, 'provider-keys.json');
    await writeFile(file, '{"version":1,"keys":{"bogus":"x"}}');
    await expect(ProviderKeyStore.open(dataDir, {})).rejects.toThrow();
  });
});

describe('provider key routes', () => {
  async function routeApp() {
    const dataDir = await temporaryDataDir();
    const settings = loadSettings({ FARMBENCH_DATA_DIR: dataDir });
    const providerKeys = await ProviderKeyStore.open(dataDir, {
      OPENCODE_API_KEY: 'oc-env-secret-7777',
    });
    const app = createConfigRoutes({
      settings,
      providerKeys,
      version: '0.0.0-test',
    } as unknown as ServerContext);
    return { app, providerKeys };
  }

  test('adds, masks, and deletes a key over HTTP', async () => {
    const { app } = await routeApp();
    const added = await app.handle(
      new Request('http://localhost/api/config/provider-keys/openrouter', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: 'sk-route-secret-wxyz' }),
      }),
    );
    expect(added.status).toBe(200);
    expect(await added.text()).not.toContain('sk-route-secret-wxyz');

    const config = await app.handle(new Request('http://localhost/api/config'));
    const text = await config.text();
    expect(text).not.toContain('sk-route-secret-wxyz');
    const body = JSON.parse(text) as {
      data: { providerKeys: ProviderKeysView };
    };
    expect(body.data.providerKeys.openrouter).toEqual({
      configured: true,
      masked: '****wxyz',
      source: 'dashboard',
    });
    expect(body.data.providerKeys.opencode.masked).toBe('****7777');

    const deleted = await app.handle(
      new Request('http://localhost/api/config/provider-keys/openrouter', {
        method: 'DELETE',
      }),
    );
    expect(deleted.status).toBe(200);
    const after = (await deleted.json()) as {
      data: { providerKeys: { openrouter: { configured: boolean } } };
    };
    expect(after.data.providerKeys.openrouter.configured).toBe(false);
  });

  test('rejects unknown providers and malformed bodies', async () => {
    const { app } = await routeApp();
    const unknown = await app.handle(
      new Request('http://localhost/api/config/provider-keys/ollama', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: 'x' }),
      }),
    );
    expect(unknown.status).toBe(404);
    const malformed = await app.handle(
      new Request('http://localhost/api/config/provider-keys/openrouter', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: '' }),
      }),
    );
    expect(malformed.status).toBe(400);
  });
});
