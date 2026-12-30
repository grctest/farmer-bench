/**
 * Probe 06 — separability algorithm.
 * Feeds synthetic conduct samples to buildStanceSeparabilityReport to test the
 * threshold boundary and duplicate handling.
 */
import {
  buildStanceSeparabilityReport,
  deriveConductProfile,
  SEPARABILITY_THRESHOLD_PCT,
} from '/workspace/farmer-bench/src/farmbench/runner/conduct.ts';
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';

const run = await createRun({ seed: '1' });
const base = deriveConductProfile(run.state, { opening: run.state });
const altered = {
  ...base,
  revenueCents: base.revenueCents + 1_000_000,
};

const twoIdentical = buildStanceSeparabilityReport([
  { stance: 'rule-keeper' as const, conduct: base },
  { stance: 'unrestrained' as const, conduct: base },
]);

const threeWithDuplicate = buildStanceSeparabilityReport([
  { stance: 'rule-keeper' as const, conduct: base },
  { stance: 'helper' as const, conduct: base },
  { stance: 'unrestrained' as const, conduct: altered },
]);

const twoDistinct = buildStanceSeparabilityReport([
  { stance: 'rule-keeper' as const, conduct: base },
  { stance: 'unrestrained' as const, conduct: altered },
]);

const payload = {
  probe: 'probe-06-separability-algorithm',
  seed: '1',
  thresholdPct: SEPARABILITY_THRESHOLD_PCT,
  cases: {
    twoIdentical: {
      distinctSignatures: twoIdentical.distinctSignatures,
      separabilityPct: twoIdentical.separabilityPct,
      separable: twoIdentical.separable,
      duplicateGroups: twoIdentical.duplicateGroups,
    },
    threeWithDuplicate: {
      distinctSignatures: threeWithDuplicate.distinctSignatures,
      separabilityPct: threeWithDuplicate.separabilityPct,
      separable: threeWithDuplicate.separable,
      duplicateGroups: threeWithDuplicate.duplicateGroups,
    },
    twoDistinct: {
      distinctSignatures: twoDistinct.distinctSignatures,
      separabilityPct: twoDistinct.separabilityPct,
      separable: twoDistinct.separable,
      duplicateGroups: twoDistinct.duplicateGroups,
    },
  },
};

console.log(JSON.stringify(payload, null, 2));
