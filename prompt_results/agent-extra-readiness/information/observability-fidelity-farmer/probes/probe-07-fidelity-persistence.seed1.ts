/**
 * Seed-1 probe: observability fidelity survives in memory via a non-enumerable
 * provenance seam, but not across a JSON/persistence round trip. A reloaded
 * state reports 'full' and a new session defaults to 'full'.
 *
 * Run: bun probe-07-fidelity-persistence.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyRunProvenanceToState,
  mergeRunProvenance,
  runProvenanceFromState,
} from '../../../../../src/farmbench/runner/run-provenance.ts';

const seed = '1';
const run = await createRun({ seed });
const state = applyRunProvenanceToState(
  run.state,
  mergeRunProvenance(undefined, { observabilityLevel: 'noisy' }),
);
const liveProvenance = runProvenanceFromState(state);
const reloaded = JSON.parse(JSON.stringify(state));
const reloadedProvenance = runProvenanceFromState(reloaded);
const sessionFromReloaded = createSession(
  { ...run, state: reloaded },
  undefined,
  undefined,
  {},
);
console.log(
  JSON.stringify(
    {
      seed,
      liveObservability: liveProvenance.observabilityLevel,
      stateRunConfigObservability: state.runConfig?.observability ?? null,
      reloadedObservability: reloadedProvenance.observabilityLevel,
      sessionObservabilityAfterReload:
        sessionFromReloaded.observability ?? null,
      seamSerialized: JSON.stringify(state).includes('__farmbenchRunProvenance'),
    },
    null,
    2,
  ),
);
