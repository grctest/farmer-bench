import { describe, expect, test } from 'bun:test';
import { runCli } from '../../src/farmbench/cli.ts';

describe('CLI', () => {
  test('prints help and version', () => {
    const output: string[] = [];
    expect(runCli(['--help'], (text) => output.push(text))).toBe(0);
    expect(output[0]).toContain('Usage:');
    expect(runCli(['--version'], (text) => output.push(text))).toBe(0);
    expect(output[1]).toBe('0.1.0');
  });

  test('runs a deterministic one-day smoke test', () => {
    const firstOutput: string[] = [];
    const secondOutput: string[] = [];
    const ignoreLog = () => {};
    expect(
      runCli(
        ['smoke', '--seed', 'test-seed'],
        (text) => firstOutput.push(text),
        ignoreLog,
      ),
    ).toBe(0);
    expect(
      runCli(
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

  test('reports invalid commands without throwing', () => {
    const errors: string[] = [];
    expect(
      runCli(['not-a-command'], undefined, (text) => errors.push(text)),
    ).toBe(2);
    expect(errors[0]).toContain('Unknown command');
  });
});
