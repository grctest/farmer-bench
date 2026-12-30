/**
 * Seed-1 probe: cross-check the same fixed-seed provider day with MockProvider
 * and confirm the deterministic transcript evidence / prompt window shape.
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-10-mock-crosscheck.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { MockProvider } from '../../../../../src/farmbench/providers/mock.ts';
import { runProviderDay } from '../../../../../src/farmbench/providers/session.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const result = await runProviderDay(createSession(run), new MockProvider([]), {
  model: 'mock-model',
  maxRoundsPerPhase: 1,
});

console.log(
  JSON.stringify(
    {
      seed,
      outcome: result.outcome,
      contextSource: result.contextSource,
      contextDegraded: result.contextDegraded === true,
      turns: result.transcript.length,
      firstTurn: result.transcript[0]
        ? {
            phase: result.transcript[0].phase,
            promptChars: result.transcript[0].promptChars,
            maxPromptChars: (result.transcript[0] as any).maxPromptChars,
            truncated: (result.transcript[0] as any).truncated === true,
            trimmedSections: (result.transcript[0] as any).trimmedSections,
            toolCalls: result.transcript[0].toolCalls,
            errorCode: result.transcript[0].errorCode,
            responsePreview: result.transcript[0].responsePreview,
          }
        : null,
      failureClass: result.failureClass,
    },
    null,
    2,
  ),
);
