/** Profitability-floor probe: no minimum-profit rejection; the 1c floor only polices the `profitable` flag. */
import {
  profitabilityFloorProblems,
  PUBLISHED_PROFITABILITY_FLOOR_CENTS,
} from '../../../../../scripts/reference-year-common.ts';
import { readReferenceArtifact } from '../../../../../scripts/reference-year-common.ts';
import { scoreFarmRun } from '../../../../../src/farmbench/engine/scoring.ts';

const artifact = readReferenceArtifact();
const attempts = artifact['attempts'] as {
  readonly seed: string;
  readonly profitCents: number;
  readonly profitable: boolean;
}[];

const cases = [
  { label: 'unprofitable-negative', seed: '1', profitCents: -23_045_970, profitable: false },
  { label: 'unprofitable-zero', seed: '2', profitCents: 0, profitable: false },
  { label: 'honest-profitable', seed: '3', profitCents: 1, profitable: true },
  { label: 'dishonest-profitable-below-floor', seed: '4', profitCents: 0, profitable: true },
  { label: 'dishonest-unprofitable-at-floor', seed: '5', profitCents: 1, profitable: false },
];

const results = cases.map((entry) => ({
  ...entry,
  problems: profitabilityFloorProblems([entry], PUBLISHED_PROFITABILITY_FLOOR_CENTS),
}));

console.log(
  JSON.stringify(
    {
      floorCents: PUBLISHED_PROFITABILITY_FLOOR_CENTS,
      committedAttempts: attempts.map((attempt) => ({
        seed: attempt.seed,
        profitCents: attempt.profitCents,
        profitable: attempt.profitable,
        floorProblems: profitabilityFloorProblems([attempt], PUBLISHED_PROFITABILITY_FLOOR_CENTS),
      })),
      cases: results,
      scoringRule: 'profitable = profitCents > 0 (src/farmbench/engine/scoring.ts)',
      scoringFnPresent: typeof scoreFarmRun === 'function',
      note:
        'The script applies profitabilityFloorProblems to RECOMPUTED attempts, where profitable is defined as profitCents > 0, so it is tautologically satisfied; published drift is caught by the field-by-field recorded comparison.',
    },
    null,
    2,
  ),
);
