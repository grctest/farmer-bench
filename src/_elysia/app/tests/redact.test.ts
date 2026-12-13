import { describe, expect, test } from 'bun:test';
import type {
  FarmBenchSettings,
  FarmScoreBreakdown,
} from '../src/benchmark.ts';
import { configView, navBreakdownView, scoreView } from '../src/redact.ts';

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
    const view = configView(settings, '0.1.1');
    expect(JSON.stringify(view)).not.toContain('sk-super-secret');
    expect(JSON.stringify(view)).not.toContain('oc-super-secret');
    expect(view.providerConfigured.openrouter).toBe(true);
    expect(view.providerConfigured.opencode).toBe(true);
  });

  test('reports ollama as configured from its base url', () => {
    expect(configView(settings, '0.1.1').providerConfigured.ollama).toBe(true);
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
