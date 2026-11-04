import { describe, expect, test } from 'bun:test';
import { runCli } from '../../src/farmbench/cli.ts';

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
      counts: { calendarCheckpoints: 20, crops: 15 },
    });
    expect(result.catalogHash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('reports invalid commands without throwing', async () => {
    const errors: string[] = [];
    expect(
      await runCli(['not-a-command'], undefined, (text) => errors.push(text)),
    ).toBe(2);
    expect(errors[0]).toContain('Unknown command');
  });
});
