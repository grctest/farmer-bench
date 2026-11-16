/** Settings. */
import { describe, expect, test } from 'bun:test';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { loadSettings } from '../../src/farmbench/settings.ts';

// @lat: [[unit#Unit test suite#settings]]
describe('settings', () => {
  test('loads defaults without requiring provider credentials', () => {
    const settings = loadSettings({});
    expect(settings.seedMode).toBe('random');
    expect(settings.logLevel).toBe('info');
    expect(settings.ollamaBaseUrl).toBe('http://localhost:11434');
    expect(settings.maxParallelRuns).toBe(1);
    expect(isAbsolute(settings.dataDir)).toBe(true);
    expect('openRouterApiKey' in settings).toBe(false);
  });

  test('validates and normalizes configured values', () => {
    const settings = loadSettings({
      FARMBENCH_DATA_DIR: join(tmpdir(), 'farmbench-data'),
      FARMBENCH_SEED_MODE: 'fixed',
      FARMBENCH_LOG_LEVEL: 'debug',
      OPENROUTER_API_KEY: 'secret-token',
      FARMBENCH_OLLAMA_BASE_URL: 'https://localhost:11434/',
      FARMBENCH_MAX_PARALLEL_RUNS: '3',
    });
    expect(settings).toEqual({
      dataDir: join(tmpdir(), 'farmbench-data'),
      seedMode: 'fixed',
      logLevel: 'debug',
      openRouterApiKey: 'secret-token',
      ollamaBaseUrl: 'https://localhost:11434',
      maxParallelRuns: 3,
      validateAlways: false,
    });
  });

  test('rejects invalid modes, unsafe concurrency, relative paths, and credential URLs', () => {
    expect(() => loadSettings({ FARMBENCH_SEED_MODE: 'sometimes' })).toThrow(
      'Invalid FarmBench settings',
    );
    expect(() =>
      loadSettings({ FARMBENCH_MAX_PARALLEL_RUNS: '9007199254740992' }),
    ).toThrow('positive safe integer');
    expect(() => loadSettings({ FARMBENCH_DATA_DIR: 'relative/path' })).toThrow(
      'absolute path',
    );
    expect(() =>
      loadSettings({
        FARMBENCH_OLLAMA_BASE_URL: 'http://user:password@localhost:11434',
      }),
    ).toThrow('without credentials');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadSettings).not.toBeAny();
