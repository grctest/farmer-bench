/** Seed-1 probe: does a real scored seed-1 year produce a rankable, schema-valid result card? */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { reconcileNavBreakdown, scoreFarmRun } from '../../../../../src/farmbench/engine/scoring.ts';
import { createRunResultRecord } from '../../../../../src/farmbench/runner/results.ts';

const report: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const score = scoreFarmRun(run.state, run.state, 'completed');
report.scoreBreakdownKeys = Object.keys(score.opening);
report.reconciliation = reconcileNavBreakdown(score.opening as never);
report.hasFieldTileBucket = Object.hasOwn(score.opening, 'fieldTileNavCents');
report.hasNpcCapacityBucket = Object.hasOwn(
  score.opening,
  'npcCapacityAdjustmentCents',
);
try {
  createRunResultRecord(
    {
      runId: 'seed1:scripted-farmer:1:1',
      seasonId: 'probe-season',
      provider: 'scripted',
      modelKey: 'scripted-farmer',
    },
    score,
  );
  report.resultCard = 'accepted';
} catch (error) {
  report.resultCard = {
    thrown: true,
    message: error instanceof Error ? error.message : String(error),
  };
}
console.log(JSON.stringify(report, null, 2));