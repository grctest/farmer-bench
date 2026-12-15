/** Models, season and play CLI entrypoints. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { runCli } from '../../src/farmbench/cli.ts';
import { collectProviderModels } from '../../src/farmbench/providers/cli.ts';
import { readSeasonManifest } from '../../src/farmbench/season/manifests.ts';
import { loadSettings } from '../../src/farmbench/settings.ts';

// @lat: [[unit#Unit test suite#models, season and play CLI entrypoints]]
describe('models, season and play CLI entrypoints', () => {
  test('describes the new entrypoints in help', async () => {
    const output: string[] = [];
    expect(await runCli(['--help'], (text) => output.push(text))).toBe(0);
    expect(output[0]).toContain('farmbench models');
    expect(output[0]).toContain('farmbench season');
    expect(output[0]).toContain('farmbench human-baseline');
    expect(output[0]).toContain('farmbench play');
  });

  test('prints command-specific help without running a season', async () => {
    const output: string[] = [];
    expect(
      await runCli(
        ['models', '--help'],
        (text) => output.push(text),
        () => {},
      ),
    ).toBe(0);
    expect(output[0]).toContain('farmbench models');
    expect(
      await runCli(
        ['season', '--help'],
        (text) => output.push(text),
        () => {},
      ),
    ).toBe(0);
    expect(output[1]).toContain('farmbench season');
  });

  test('lists mock provider models without credentials or a server', async () => {
    const output: string[] = [];
    expect(
      await runCli(
        ['models', '--provider', 'mock', '--model', 'mock-model'],
        (text) => output.push(text),
        () => {},
      ),
    ).toBe(0);
    expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
      kind: 'provider_models',
      providers: [
        {
          provider: 'mock',
          preflight: { ok: true },
          models: [{ id: 'mock-model', supportsTools: true }],
        },
      ],
    });
  });

  test('collects provider models programmatically', async () => {
    const report = await collectProviderModels(
      'mock',
      loadSettings({}),
      'mock-model',
    );
    expect(report.provider).toBe('mock');
    expect(report.preflight.ok).toBe(true);
    expect(report.models).toEqual([
      { id: 'mock-model', contextTokens: 0, supportsTools: true },
    ]);
  });

  test('runs a scripted season and auto-writes the manifest and report', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-season-cli-'));
    try {
      const output: string[] = [];
      const errors: string[] = [];
      const code = await runCli(
        [
          'season',
          '--provider',
          'scripted',
          '--model',
          'model-a',
          '--seed',
          'season-cli',
          '--runs',
          '1',
          '--days',
          '1',
          '--session-span',
          '7',
          '--data-dir',
          dataDir,
          '--manifest-at',
          '2026-01-01T00:00:00.000Z',
        ],
        (text) => output.push(text),
        (text) => errors.push(text),
      );
      expect(code).toBe(0);
      const result = JSON.parse(output[0] ?? '{}');
      expect(result).toMatchObject({
        kind: 'season_run',
        seasonId: 'cli-season',
        provider: 'scripted',
        models: ['model-a'],
      });
      expect(result.manifestPath).toContain('manifest.json');
      expect(result.attempts[0]).toMatchObject({
        runId: 'cli-season:model-a:season-cli:1',
        status: 'completed',
      });
      const stored = await readSeasonManifest(dataDir, 'cli-season');
      expect(stored.generatedAt).toBe('2026-01-01T00:00:00.000Z');
      expect(stored.attempts[0]?.modelSettings?.sessionSpanDays).toBe(7);
      expect(await Bun.file(result.reportPath).exists()).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('replays play commands non-interactively', async () => {
    const output: string[] = [];
    expect(
      await runCli(
        [
          'play',
          '--seed',
          'play-cli',
          '--commands',
          JSON.stringify(['call {"name":"get_observation","args":{}}', 'quit']),
        ],
        (text) => output.push(text),
        () => {},
      ),
    ).toBe(0);
    expect(output.join('\n')).toContain('"code":"OK"');
    expect(output.join('\n')).toContain('Leaving play mode.');
  }, 120_000);

  test('rejects unknown model and season options', async () => {
    const errors: string[] = [];
    expect(
      await runCli(
        ['models', '--provider', 'unknown'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain('--provider');
    expect(
      await runCli(
        ['season', '--provider', 'openrouter'],
        () => {},
        (text) => errors.push(text),
        {},
      ),
    ).toBe(1);
    expect(errors[1]).toContain('OPENROUTER_API_KEY');
  });

  test('rejects unpublished session spans', async () => {
    const errors: string[] = [];
    expect(
      await runCli(
        ['season', '--session-span', '3'],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain('--session-span');
  });

  test('rejects opencode seasons without a configured key', async () => {
    const errors: string[] = [];
    expect(
      await runCli(
        ['season', '--provider', 'opencode'],
        () => {},
        (text) => errors.push(text),
        {},
      ),
    ).toBe(1);
    expect(errors.some((text) => text.includes('OPENCODE_API_KEY'))).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(readSeasonManifest).not.toBeAny();
expectTypeOf(runCli).not.toBeAny();
