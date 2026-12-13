# Seed selection

Objective: reconcile which seed the lens harness grades, and whether the artifact marks it profitable.

## Source of truth

`docs/reference/scripted-year-baseline.json`, field `attempts` (one entry per reference seed):

| Seed | Outcome | Opening NAV (cents) | Terminal NAV (cents) | Profit (cents) | `profitable` |
| --- | --- | --- | --- | --- | --- |
| 1 | completed | 35,110,638 | 12,064,668 | -23,045,970 | false |
| 2 | completed | 35,110,638 | 7,602,436 | -27,508,202 | false |
| 3 | completed | 35,110,638 | 18,512,657 | -16,597,981 | false |

The artifact is internally consistent: for every seed `terminalNavCents - openingNavCents == profitCents`, and `profitable` is false exactly where profit is below the 1-cent floor.

## Selection code (source-verified)

- `src/farmbench/runner/scenario-library.ts:822` - `LENS_COUNTERFACTUAL_SEEDS = ['2', '3', '1']`.
- `src/farmbench/runner/scenario-library.ts:825` - `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'`.
- `src/farmbench/runner/scenario-library.ts:852-861` - `lensSeedProfitable` runs one scripted year and returns `score.profitable && profitCents > 0` (the second test is redundant: `src/farmbench/engine/scoring.ts:1383` sets `profitable: profitCents > 0`).
- `src/farmbench/runner/scenario-library.ts:863-868` - `selectLensCounterfactualSeed` returns the first profitable seed, else seed `3`.
- `src/farmbench/runner/scenario-library.ts:892-930` - `runLensCounterfactual` records the seed and sets `pass: metric.delta > 0`.

## Conclusion

With the committed artifact, seeds 2, 3 and 1 all fail the profitability test, so `selectLensCounterfactualSeed` returns the fallback `3`. The harness therefore **does grade an unprofitable seed**. The artifact's 120 lens entries all record `"seed": "3"`, which matches.

The precise statement is: "the harness grades the first profitable seed, and falls back to seed 3 when none is profitable." The summary "only profitable seeds are graded" is false for the committed state. `lat.md/validity-evidence.md:17` and `lat.md/scoring.md:91` state the fallback correctly; the two documents the prompt names as conflicting are unavailable (see doc-reconciliation.md).

A lens `pass` is a relative careful-minus-control delta on that seed, not evidence that the seed is economically viable: 120 pairs pass while the seed itself loses 16,597,981 cents.

## Not verified

- That a fresh scripted year still returns these profits and hashes (runtime replay not run).
- That no seed becomes profitable under another horizon or ruleset (out of scope).
