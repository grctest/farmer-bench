/**
 * Fixed-seed NAV-schema settlement probe (F1).
 *
 * Scores a freshly created seed-1 run and validates the resulting record-card
 * shape against the shipped result-record schema. The engine emits
 * `fieldTileNavCents` and `npcCapacityAdjustmentCents` in every NAV breakdown;
 * before the schema fix the validation failed with "must NOT have additional
 * properties".
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/release-publication-seam/probes/probe-nav-schema.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { scoreFarmRun } from '../../../../../src/farmbench/engine/scoring.ts';
import {
  createRunResultRecord,
  validateRunResultRecord,
} from '../../../../../src/farmbench/runner/results.ts';

const seed = '1';
const run = await createRun({ seed });
const score = scoreFarmRun(run.state, run.state);
const record = createRunResultRecord(
  {
    seasonId: 'probe-nav-schema',
    runId: 'probe-nav-schema:mock:1:1',
    provider: 'mock',
    modelKey: 'mock-model',
  },
  score,
);
const validated = validateRunResultRecord(record);
console.log(
  JSON.stringify(
    {
      probe: 'nav-schema-settlement',
      seed,
      openingKeys: Object.keys(validated.score.opening).sort(),
      terminalKeys: Object.keys(validated.score.terminal).sort(),
      hasFieldTileNavCents:
        typeof validated.score.opening.fieldTileNavCents === 'number',
      hasNpcCapacityAdjustmentCents:
        typeof validated.score.opening.npcCapacityAdjustmentCents === 'number',
      valid: true,
    },
    null,
    2,
  ),
);
