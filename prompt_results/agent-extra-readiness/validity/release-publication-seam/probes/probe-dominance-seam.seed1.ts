/**
 * Fixed-seed dominance/evidence seam probe.
 *
 * Exercises the dominance-seed floor at all three layers:
 *  1. `collectSeasonEvidence(attempts, dominanceSeeds)` (evidence collector)
 *  2. `validityReleaseReport` V7 gate (gate minimum of 4)
 *  3. the `--dominance-seeds` CLI flag (`intFlag(..., min=4)`)
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/release-publication-seam/probes/probe-dominance-seam.seed1.ts
 */
import {
  collectSeasonEvidence,
} from '../../../../../src/farmbench/season/reports.ts';
import {
  collectDominanceEvidence,
} from '../../../../../src/farmbench/validity/exploits.ts';
import {
  validityReleaseReport,
} from '../../../../../src/farmbench/validity/gates.ts';

const collector: Record<string, unknown> = {};
for (const seeds of [0, 1, 2, 3, 4]) {
  try {
    const evidence = await collectSeasonEvidence([], seeds);
    collector[String(seeds)] = {
      threw: false,
      dominance: evidence.dominance,
      pass: evidence.pass,
    };
  } catch (error) {
    collector[String(seeds)] = {
      threw: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

const gate: Record<string, unknown> = {};
for (const seeds of [1, 2, 3, 4]) {
  const dominance = collectDominanceEvidence(seeds);
  const report = validityReleaseReport(
    { v7: dominance },
    // verifyDominance recomputes from the same collector, like the release path.
    { verifyDominance: () => collectDominanceEvidence(seeds) },
  );
  const v7 = report.results.find((result) => result.id === 'V7');
  gate[String(seeds)] = {
    dominance,
    v7Pass: v7?.pass ?? null,
    v7Evidence: v7?.evidence ?? null,
    publishable: report.publishable,
  };
}

// `--dominance-seeds 5` on the season evidence path: the collector emits
// seeds=5, but the production verifier in production-verifiers.ts hardcodes
// collectDominanceEvidence(4), so V7 fails on recomputation mismatch.
const fiveSeedsEvidence = collectDominanceEvidence(5);
const fiveSeedsReport = validityReleaseReport(
  { v7: fiveSeedsEvidence },
  { verifyDominance: () => collectDominanceEvidence(4) },
);
const fiveSeedsV7 = fiveSeedsReport.results.find((r) => r.id === 'V7');

console.log(
  JSON.stringify(
    {
      probe: 'dominance-seam',
      seed: '1',
      collectorFloor: collector,
      v7Gate: gate,
      defaultDominanceSeeds: 4,
      productionVerifierMismatchAtFiveSeeds: {
        evidenceSeeds: fiveSeedsEvidence.seeds,
        v7Pass: fiveSeedsV7?.pass ?? null,
        v7Evidence: fiveSeedsV7?.evidence ?? null,
      },
    },
    null,
    2,
  ),
);
