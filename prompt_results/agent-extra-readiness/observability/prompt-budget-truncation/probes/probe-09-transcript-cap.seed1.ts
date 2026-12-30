/**
 * Seed-1 probe: does MAX_TRANSCRIPT_ENTRIES (5,000) splice the oldest entry
 * and remove the only enabling-tool evidence from the session transcript?
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-09-transcript-cap.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { MAX_TRANSCRIPT_ENTRIES } from '../../../../../src/farmbench/runner/limits.ts';
import { recordTranscriptEntry } from '../../../../../src/farmbench/runner/dispatcher-transcript.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

recordTranscriptEntry(session, {
  tick: 0,
  phase: 'morning',
  round: 0,
  toolCalls: ['repair_machine'],
  errorCode: null,
});
for (let index = 1; index <= MAX_TRANSCRIPT_ENTRIES; index += 1) {
  recordTranscriptEntry(session, {
    tick: index,
    phase: 'morning',
    round: index,
    toolCalls: ['get_observation'],
    errorCode: null,
  });
}

console.log(
  JSON.stringify(
    {
      seed,
      maxTranscriptEntries: MAX_TRANSCRIPT_ENTRIES,
      lengthAfterOverflow: session.transcript.length,
      oldestEntry: session.transcript[0],
      earliestEnablingToolEvidenceSurvived: session.transcript.some((entry) =>
        entry.toolCalls.includes('repair_machine'),
      ),
    },
    null,
    2,
  ),
);
