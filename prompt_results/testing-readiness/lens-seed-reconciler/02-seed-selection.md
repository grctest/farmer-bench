# 02 - Seed selection

Requirement: `selectLensCounterfactualSeed` must grade only seeds the artifact marks profitable (`lat.md/validity-evidence.md#Counterfactual lens harness`).

## Source (source-verified)

`src/farmbench/runner/scenario-library.ts`:

- `LENS_COUNTERFACTUAL_SEEDS = ['2','3','1']` (826), commented "ordered by verified profitability".
- `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'` (829).
- `lensSeedProfitable(seed)` (856-864) runs one full scripted year through `runScriptedFarmYears(seed, 1, 'dispatcher', ..., { allFields: true })` and returns `result.score.profitable && result.score.profitCents > 0`, memoized per seed in `lensSeedProfitability`.
- `selectLensCounterfactualSeed` (867-872) returns the first profitable seed, else the fallback 3.
- `runLensCounterfactual` (896-936) uses the passed seed or calls the selector; `runAllLensCounterfactuals` (939-948) does the same once for all 120 lenses.

## Reconciliation

Given the artifact's three `profitable: false` attempts, the selector evaluates all three candidates (three full scripted years) and returns 3, which is exactly the seed recorded on every lens entry. The selection is consistent with the artifact, but the premise "only profitable seeds are graded" is false in practice: the harness grades seed 3, which the artifact marks unprofitable. The docs now describe this fallback explicitly (`lat.md/scripts-and-tooling.md` line 37, `lat.md/scoring.md` lines 99-101).

## Cost consequence (source-verified, not runtime-probed)

Every fresh process that calls the selector without an explicit seed - including `scripts/check-reference-year.ts --lenses 1` via `boundedLensCounterfactuals` (79-88) - pays for three full scripted years before the first lens (each lens is then about 65 s in the sampled probe). The artifact already records that no seed is profitable, so the three years re-derive a known answer.

## Stale comment

`V6_PERSONA_COUNTERFACTUAL_SEED = '3'` (951) is commented "Published profitable seed ... never seed 1", and `runAllLensCounterfactuals` (938) says "on one profitable seed". The artifact settles both: seed 3 is the fallback and is unprofitable.
