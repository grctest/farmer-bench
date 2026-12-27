import { describe, expect, test } from 'bun:test';
import type {
  FarmBenchSettings,
  FarmOutcome,
  FarmScoreBreakdown,
  RunResultRecord,
} from '../src/benchmark.ts';
import type { ProviderKeysView } from '../src/protocol.ts';
import {
  configView,
  navBreakdownView,
  runListItem,
  scoreView,
} from '../src/redact.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#redact]]
const providerKeys: ProviderKeysView = {
  openrouter: { configured: true, masked: '****cret', source: 'dashboard' },
  opencode: { configured: true, masked: '****cret', source: 'dashboard' },
};

const settings: FarmBenchSettings = {
  dataDir: '/data',
  seedMode: 'fixed',
  logLevel: 'info',
  openRouterApiKey: 'sk-super-secret',
  opencodeApiKey: 'oc-super-secret',
  opencodeBaseUrl: 'https://opencode.ai/inference/openai/v1',
  ollamaBaseUrl: 'http://localhost:11434',
  maxParallelRuns: 2,
  validateAlways: false,
};

describe('config redaction', () => {
  test('never serializes the provider key', () => {
    const view = configView(settings, '0.1.1', providerKeys);
    expect(JSON.stringify(view)).not.toContain('sk-super-secret');
    expect(JSON.stringify(view)).not.toContain('oc-super-secret');
    expect(view.providerKeys.openrouter.configured).toBe(true);
    expect(view.providerKeys.opencode.configured).toBe(true);
  });

  test('projects unconfigured providers without inventing a mask', () => {
    const view = configView(settings, '0.1.1', {
      openrouter: { configured: false, masked: null, source: null },
      opencode: { configured: false, masked: null, source: null },
    });
    expect(view.providerKeys.openrouter.masked).toBeNull();
    expect(view.providerKeys.opencode.source).toBeNull();
  });
});

describe('nav redaction', () => {
  test('keeps only finite numeric entries', () => {
    expect(
      navBreakdownView({
        cash: 100,
        debt: -50,
        label: 'ignored',
        bad: Number.NaN,
      }),
    ).toEqual({ cash: 100, debt: -50 });
  });

  test('projects a score without dropping cents', () => {
    const score = {
      opening: { total: 1_000 },
      terminal: { total: 1_500 },
      profitCents: 500,
      profitable: true,
      outcome: 'completed',
    } as unknown as FarmScoreBreakdown;
    const view = scoreView(score);
    expect(view.terminal.total).toBe(1_500);
    expect(view.profitCents).toBe(500);
    expect(view.outcome).toBe('completed');
  });
});

describe('run list items', () => {
  const identity = { provider: 'human', modelKey: 'local', runId: 'run-1' };
  const record = (outcome: FarmOutcome) =>
    ({
      seasonId: 'human-play',
      score: {
        outcome,
        terminal: { total: 1_000 },
        profitable: outcome === 'completed',
      },
    }) as unknown as RunResultRecord;

  test('a failed result card is not labelled completed', () => {
    const item = runListItem({
      identity,
      record: record('agent_failure'),
      hasManifest: true,
      hasArchive: true,
    });
    expect(item.status).toBe('failed');
  });

  test('a finished season is completed', () => {
    for (const outcome of ['completed', 'bankrupt'] as const) {
      const item = runListItem({
        identity,
        record: record(outcome),
        hasManifest: true,
        hasArchive: true,
      });
      expect(item.status).toBe('completed');
    }
  });

  test('projects a recorded failure class and omits it when not recorded', () => {
    const failed = runListItem({
      identity,
      record: {
        ...record('agent_failure'),
        failureClass: 'harness_error',
      } as unknown as RunResultRecord,
      hasManifest: true,
      hasArchive: true,
    });
    expect(failed.failureClass).toBe('harness_error');

    const unrecorded = runListItem({
      identity,
      record: record('agent_failure'),
      hasManifest: true,
      hasArchive: true,
    });
    expect(unrecorded.failureClass).toBeUndefined();
  });

  test('without a result card the caller keeps the stored status', () => {
    const item = runListItem({
      identity,
      hasManifest: false,
      hasArchive: false,
    });
    expect(item.status).toBeUndefined();
  });

  test('publishes mode, autonomy, seed and board eligibility on the run row', () => {
    const ai = runListItem({
      identity: { provider: 'openrouter', modelKey: 'model-x', runId: 'run-2' },
      record: record('completed'),
      hasManifest: true,
      hasArchive: true,
      mode: 'realism_v1',
      seed: 'seed-42',
      boardEligible: true,
    });
    expect(ai.mode).toBe('realism_v1');
    expect(ai.autonomy).toBe('ai');
    expect(ai.seed).toBe('seed-42');
    expect(ai.boardEligible).toBe(true);

    const human = runListItem({
      identity,
      hasManifest: false,
      hasArchive: false,
    });
    expect(human.autonomy).toBe('human');
    expect(human.mode).toBeUndefined();
    expect(human.seed).toBeUndefined();
    expect(human.boardEligible).toBeUndefined();
  });
});
