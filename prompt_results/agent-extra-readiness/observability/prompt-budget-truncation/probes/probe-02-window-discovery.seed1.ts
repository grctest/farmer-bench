/**
 * Seed-1 probe: how is the observation window chosen, and does an empty or
 * invalid adapter listing silently shrink the window to the 12k fallback?
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-02-window-discovery.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { MockProvider } from '../../../../../src/farmbench/providers/mock.ts';
import { ScriptedProvider } from '../../../../../src/farmbench/providers/scripted.ts';
import { discoverObservationChars, runProviderDay } from '../../../../../src/farmbench/providers/session.ts';

const seededScript = (models: any) =>
  new ScriptedProvider(() => ({ calls: [] }), models === undefined ? {} : { models });

const cases = [
  {
    label: 'scripted-empty-list',
    adapter: seededScript([]),
    model: 'scripted-model',
    explicit: undefined as number | undefined,
  },
  {
    label: 'scripted-context-zero',
    adapter: seededScript([{ id: 'scripted-model', contextTokens: 0, supportsTools: true }]),
    model: 'scripted-model',
    explicit: undefined,
  },
  {
    label: 'scripted-context-32768',
    adapter: seededScript([{ id: 'scripted-model', contextTokens: 32768, supportsTools: true }]),
    model: 'scripted-model',
    explicit: undefined,
  },
  {
    label: 'mock-empty-list',
    adapter: new MockProvider([]),
    model: 'mock-model',
    explicit: undefined,
  },
  {
    label: 'mock-context-8192',
    adapter: new MockProvider([{ id: 'mock-model', contextTokens: 8192, supportsTools: true }]),
    model: 'mock-model',
    explicit: undefined,
  },
  {
    label: 'explicit-20000',
    adapter: seededScript([]),
    model: 'scripted-model',
    explicit: 20000,
  },
];

const discovery = [];
for (const entry of cases) {
  discovery.push({
    label: entry.label,
    ...(await discoverObservationChars(entry.adapter, entry.model, entry.explicit)),
  });
}

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const observed = await runProviderDay(
  createSession(run),
  new ScriptedProvider(() => ({ calls: [] })),
  { model: 'scripted-model', maxRoundsPerPhase: 1 },
);
const observedContext = {
  contextSource: observed.contextSource,
  contextTokens: observed.contextTokens,
  contextDegraded: observed.contextDegraded,
  outcome: observed.outcome,
  turn0: observed.transcript[0]
    ? {
        promptChars: observed.transcript[0].promptChars,
        budgetChars: (observed.transcript[0] as any).budgetChars,
        maxPromptChars: (observed.transcript[0] as any).maxPromptChars,
      }
    : null,
};

console.log(JSON.stringify({ discovery, observedContext }, null, 2));
