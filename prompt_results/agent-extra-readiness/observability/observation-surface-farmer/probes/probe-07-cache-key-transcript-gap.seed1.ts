/**
 * Seed-1 probe: does the observation cache key distinguish transcript entries
 * that differ only by phase/deltas (ignored by observationCacheKey)?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-07-cache-key-transcript-gap.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const state: any = run.state;
const base = {
  tick: 0, round: 0, toolCalls: ['get_observation'], errorCode: null,
};
const a = cachedObservation(state, {
  seed,
  transcript: [{ ...base, phase: 'morning', promptFingerprint: 'aaa', deltas: [] }],
});
const b = cachedObservation(state, {
  seed,
  transcript: [{ ...base, phase: 'night', promptFingerprint: 'bbb', deltas: [{ kind: 'cash', delta: 999 }] }],
});
console.log(JSON.stringify({
  seed,
  sameRef: a === b,
  activityTranscriptShown: (a as any).activity?.transcript,
  note: 'observationCacheKey only hashes tick/round/errorCode/toolCalls; phase, promptFingerprint and deltas are omitted.',
}, null, 2));
