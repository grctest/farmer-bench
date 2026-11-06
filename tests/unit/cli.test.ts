import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCli } from '../../src/farmbench/cli.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { finishRun } from '../../src/farmbench/persistence/run-manager.ts';
import { openRunStore } from '../../src/farmbench/persistence/run-store.ts';

describe('CLI', () => {
  test('prints help and version', async () => {
    const output: string[] = [];
    expect(await runCli(['--help'], (text) => output.push(text))).toBe(0);
    expect(output[0]).toContain('Usage:');
    expect(output[0]).toContain(
      'Advance a deterministic no-op year (not an AI evaluation)',
    );
    expect(await runCli(['--version'], (text) => output.push(text))).toBe(0);
    expect(output[1]).toBe('0.1.0');
  });

  test('runs a deterministic one-day smoke test', async () => {
    const firstOutput: string[] = [];
    const secondOutput: string[] = [];
    const ignoreLog = () => {};
    expect(
      await runCli(
        ['smoke', '--seed', 'test-seed'],
        (text) => firstOutput.push(text),
        ignoreLog,
      ),
    ).toBe(0);
    expect(
      await runCli(
        ['smoke', '--seed', 'test-seed'],
        (text) => secondOutput.push(text),
        ignoreLog,
      ),
    ).toBe(0);
    expect(firstOutput[0]).toBe(secondOutput[0]);
    expect(JSON.parse(firstOutput[0] ?? '{}')).toMatchObject({
      kind: 'm0_noop_clock_smoke',
      phasesAdvanced: 4,
      finalClock: { yearIndex: 0, day: 2, phase: 'morning', ticks: 4 },
    });
  });

  test('loads and hashes all catalogs', async () => {
    const output: string[] = [];
    expect(
      await runCli(['catalog', 'check'], (text) => output.push(text)),
    ).toBe(0);
    const result = JSON.parse(output[0] ?? '{}');
    expect(result).toMatchObject({
      kind: 'catalog_check',
      counts: {
        calendarCheckpoints: 20,
        crops: 15,
        grainHandlingProfiles: 14,
      },
    });
    expect(result.catalogHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('archives and verifies a scored run using its stored run ID', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-verify-'));
    try {
      const run = await createRun({ seed: 'verify-run-test' });
      const store = openRunStore(join(dir, 'run.sqlite'));
      store.createRun(
        {
          runId: 'non-default-run-id',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      finishRun(store, 'non-default-run-id');
      store.close();

      const output: string[] = [];
      expect(
        await runCli(
          ['archive-run', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
        kind: 'archive_run',
        runId: 'non-default-run-id',
      });

      expect(
        await runCli(
          ['verify-run', dir],
          (text) => output.push(text),
          () => {},
        ),
      ).toBe(0);
      expect(JSON.parse(output[1] ?? '{}')).toMatchObject({
        kind: 'verify_run',
        ok: true,
      });

      writeFileSync(join(dir, 'unexpected.txt'), 'extra file');
      const errors: string[] = [];
      expect(
        await runCli(
          ['verify-run', dir],
          () => {},
          (text) => errors.push(text),
        ),
      ).toBe(1);
      expect(errors[0]).toContain('archive or state manifest');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('reports invalid commands without throwing', async () => {
    const errors: string[] = [];
    expect(
      await runCli(['not-a-command'], undefined, (text) => errors.push(text)),
    ).toBe(2);
    expect(errors[0]).toContain('Unknown command');
  });
});
