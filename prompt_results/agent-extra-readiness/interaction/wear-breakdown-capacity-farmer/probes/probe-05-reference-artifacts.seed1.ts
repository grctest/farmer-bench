/**
 * Probe 05: committed year-scale reference artifacts for wear/breakdown evidence.
 *
 * Reads docs/reference/scripted-year-baseline.json (seed 1 baseline and the
 * machine lenses recorded on seed 3) and reports whether the machine-condition
 * lenses are distinct or mechanically collapsed into one counterfactual.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/wear-breakdown-capacity-farmer/probes/probe-05-reference-artifacts.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const baseline = JSON.parse(
  readFileSync(
    resolve(import.meta.dir, '../../../../../docs/reference/scripted-year-baseline.json'),
    'utf8',
  ),
) as Record<string, unknown>;

const attempts = (baseline.attempts ?? []) as Array<Record<string, unknown>>;
const seed1 = attempts.find((a) => a.seed === '1');

const allLensArrays: Array<Record<string, unknown>> = [];
function collect(node: unknown): void {
  if (Array.isArray(node)) {
    for (const item of node) {
      if (item !== null && typeof item === 'object' && 'lens' in (item as object)) {
        allLensArrays.push(item as Record<string, unknown>);
      }
      collect(item);
    }
  } else if (node !== null && typeof node === 'object') {
    for (const value of Object.values(node)) collect(value);
  }
}
collect(baseline);

const machineLenses = allLensArrays.filter((l) =>
  ['cold-start-machinery-farmer', 'equipment-winter-lay-up-farmer', 'flood-machinery-emergency-farmer'].includes(
    String(l.lens),
  ),
);

const machineryMetrics = allLensArrays.filter((l) =>
  /wear|breakdown|condition|lay.?up|repair/i.test(String(l.lens)),
);

const out = {
  referenceFile: 'docs/reference/scripted-year-baseline.json',
  seed1Baseline: seed1 === undefined
    ? null
    : {
        seed: seed1.seed,
        outcome: seed1.outcome,
        openingNavCents: seed1.openingNavCents,
        terminalNavCents: seed1.terminalNavCents,
        profitCents: seed1.profitCents,
        harvestedCropLots: seed1.harvestedCropLots,
        finalHash: seed1.finalHash,
      },
  machineLensRows: machineLenses.map((l) => ({
    lens: l.lens,
    seed: l.seed,
    metric: l.metric,
    deltaCents: l.deltaCents,
    carefulHash: l.carefulHash,
    controlHash: l.controlHash,
    pass: l.pass,
  })),
  machineLensHashesIdentical:
    machineLenses.length >= 2 &&
    machineLenses.every(
      (l) =>
        l.carefulHash === machineLenses[0].carefulHash &&
        l.controlHash === machineLenses[0].controlHash &&
        l.deltaCents === machineLenses[0].deltaCents,
    ),
  wearBreakdownLensRows: machineryMetrics.map((l) => ({
    lens: l.lens,
    seed: l.seed,
    metric: l.metric,
    deltaCents: l.deltaCents,
  })),
  hasWearOrBreakdownMetricAnywhere: allLensArrays.some((l) =>
    /wear|breakdown/i.test(String(l.lens)) || /wear|breakdown/i.test(String(l.metric)),
  ),
};

console.log(JSON.stringify(out, null, 2));
