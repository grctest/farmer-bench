import { describe, expect, test } from 'bun:test';
import { buildJobCommand } from '../src/jobs/kinds.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#kinds]]
const OPTIONS = { dataDir: '/data' };

describe('job command building', () => {
  test('generates a unique season id when none is given', () => {
    const first = buildJobCommand(
      { kind: 'season', provider: 'mock', models: ['mock-model'] },
      OPTIONS,
    );
    const second = buildJobCommand(
      { kind: 'season', provider: 'mock', models: ['mock-model'] },
      OPTIONS,
    );
    expect(first.seasonId).toMatch(/^web-[0-9a-f]{8}$/);
    expect(first.seasonId).not.toBe(second.seasonId);
    expect(first.argv).toContain('--season');
  });

  test('keeps an explicit season id', () => {
    const command = buildJobCommand(
      {
        kind: 'season',
        seasonId: 'operator-season',
        provider: 'mock',
        models: ['mock-model'],
      },
      OPTIONS,
    );
    expect(command.seasonId).toBe('operator-season');
    expect(command.argv[command.argv.indexOf('--season') + 1]).toBe(
      'operator-season',
    );
  });

  test('forwards the small-sample flag', () => {
    const command = buildJobCommand(
      {
        kind: 'season',
        provider: 'mock',
        models: ['mock-model'],
        allowSmallSample: true,
      },
      OPTIONS,
    );
    expect(command.argv).toContain('--allow-small-sample');
  });

  test('gives ai-driven runs their own season id', () => {
    const command = buildJobCommand(
      { kind: 'run', driver: 'ai', provider: 'mock', model: 'mock-model' },
      OPTIONS,
    );
    expect(command.seasonId).toMatch(/^web-[0-9a-f]{8}$/);
    expect(command.argv).toContain('--season');
    expect(command.argv.join(' ')).toMatch(/--season web-[0-9a-f]{8}/);
  });

  test('forwards the session span for seasons and ai runs', () => {
    const season = buildJobCommand(
      {
        kind: 'season',
        provider: 'mock',
        models: ['mock-model'],
        sessionSpanDays: 7,
      },
      OPTIONS,
    );
    expect(season.argv[season.argv.indexOf('--session-span') + 1]).toBe('7');
    const run = buildJobCommand(
      {
        kind: 'run',
        driver: 'ai',
        provider: 'mock',
        model: 'mock-model',
        sessionSpanDays: 30,
      },
      OPTIONS,
    );
    expect(run.argv[run.argv.indexOf('--session-span') + 1]).toBe('30');
  });
});
