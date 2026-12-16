import { describe, expect, test } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadSettings } from '../src/benchmark.ts';
import type { ServerContext } from '../src/context.ts';
import type { ProviderModelsView } from '../src/protocol.ts';
import { createProviderModelCatalog } from '../src/provider-models.ts';
import { createModelRoutes, providerModelsView } from '../src/routes/models.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#provider-models]]
function view(provider: string): ProviderModelsView {
  return {
    provider,
    preflight: { ok: true, message: 'ok' },
    models: [],
    fetchedAt: '2026-01-01T00:00:00.000Z',
    cached: false,
  };
}

describe('provider model catalog', () => {
  test('caches until the ttl, shares in-flight loads, and refreshes', async () => {
    let now = 1_000;
    let loads = 0;
    const catalog = createProviderModelCatalog({
      load: async (provider) => {
        loads += 1;
        return view(provider);
      },
      now: () => now,
      ttlMs: 100,
    });
    const [first, second] = await Promise.all([
      catalog.load('mock'),
      catalog.load('mock'),
    ]);
    expect(loads).toBe(1);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(false);
    const cached = await catalog.load('mock');
    expect(cached.cached).toBe(true);
    expect(loads).toBe(1);
    now += 200;
    await catalog.load('mock');
    expect(loads).toBe(2);
    await catalog.load('mock', true);
    expect(loads).toBe(3);
  });

  test('keeps separate cache entries per endpoint key', async () => {
    let loads = 0;
    const catalog = createProviderModelCatalog({
      load: async (provider) => {
        loads += 1;
        return view(provider);
      },
      ttlMs: 100_000,
    });
    await catalog.load('ollama', false, 'ollama:http://a');
    await catalog.load('ollama', false, 'ollama:http://b');
    expect(loads).toBe(2);
    const again = await catalog.load('ollama', false, 'ollama:http://a');
    expect(again.cached).toBe(true);
    expect(loads).toBe(2);
  });

  test('lists mock models with preflight state', async () => {
    const settings = loadSettings({
      FARMBENCH_DATA_DIR: join(tmpdir(), 'farmbench-models-test'),
    });
    const result = await providerModelsView('mock', settings);
    expect(result.provider).toBe('mock');
    expect(result.preflight.ok).toBe(true);
    expect(result.models).toEqual([
      { id: 'mock-model', contextTokens: 0, supportsTools: true },
    ]);
  });

  test('serves the cached catalog over HTTP and rejects unknown providers', async () => {
    const settings = loadSettings({
      FARMBENCH_DATA_DIR: join(tmpdir(), 'farmbench-models-route'),
    });
    let revision = 0;
    const providerKeys = {
      settingsFor: (value: ReturnType<typeof loadSettings>) => value,
      revision: () => revision,
    };
    const app = createModelRoutes({
      settings,
      providerKeys,
    } as unknown as ServerContext);
    const response = await app.handle(
      new Request('http://localhost/api/models?provider=mock'),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      kind: string;
      data: ProviderModelsView;
    };
    expect(body.kind).toBe('api_ok');
    expect(body.data.models).toEqual([
      { id: 'mock-model', contextTokens: 0, supportsTools: true },
    ]);
    const again = await app.handle(
      new Request('http://localhost/api/models?provider=mock'),
    );
    expect(
      ((await again.json()) as { data: ProviderModelsView }).data.cached,
    ).toBe(true);
    revision += 1;
    const afterRevision = await app.handle(
      new Request('http://localhost/api/models?provider=mock'),
    );
    expect(
      ((await afterRevision.json()) as { data: ProviderModelsView }).data
        .cached,
    ).toBe(false);
    const invalid = await app.handle(
      new Request('http://localhost/api/models?provider=nope'),
    );
    expect(invalid.status).toBe(400);
  });
});
