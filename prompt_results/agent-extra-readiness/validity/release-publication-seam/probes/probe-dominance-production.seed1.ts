/**
 * Fixed-seed dominance production-verifier probe.
 *
 * Verifies the fix for F6: `createProductionVerifiers({ dominanceSeeds: 5 })`
 * recomputes the V7 sweep at the requested size, so a five-seed sweep passes
 * V7 instead of failing on a hardcoded four-seed recomputation mismatch.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/release-publication-seam/probes/probe-dominance-production.seed1.ts
 */
import {
  collectDominanceEvidence,
} from '../../../../../src/farmbench/validity/exploits.ts';
import {
  validityReleaseReport,
} from '../../../../../src/farmbench/validity/gates.ts';
import {
  createProductionVerifiers,
} from '../../../../../src/farmbench/validity/production-verifiers.ts';

const fiveSeeds = collectDominanceEvidence(5);
const fiveProduced = await createProductionVerifiers({ dominanceSeeds: 5 });
const fiveReport = validityReleaseReport(
  { v7: fiveSeeds },
  fiveProduced.verifiers,
);
const fiveV7 = fiveReport.results.find((result) => result.id === 'V7');

const fourSeeds = collectDominanceEvidence(4);
const defaultProduced = await createProductionVerifiers({});
const fourReport = validityReleaseReport(
  { v7: fourSeeds },
  defaultProduced.verifiers,
);
const fourV7 = fourReport.results.find((result) => result.id === 'V7');

console.log(
  JSON.stringify(
    {
      probe: 'dominance-production-verifier',
      seed: '1',
      fiveSeeds: {
        evidenceSeeds: fiveSeeds.seeds,
        recomputedSeeds: fiveProduced.results.dominance.seeds,
        v7Pass: fiveV7?.pass ?? null,
        v7Evidence: fiveV7?.evidence ?? null,
      },
      fourSeeds: {
        evidenceSeeds: fourSeeds.seeds,
        recomputedSeeds: defaultProduced.results.dominance.seeds,
        v7Pass: fourV7?.pass ?? null,
        v7Evidence: fourV7?.evidence ?? null,
      },
    },
    null,
    2,
  ),
);
