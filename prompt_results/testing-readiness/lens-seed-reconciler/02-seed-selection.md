# Seed selection

## What the design promises

- `lat.md/validity-evidence.md#Counterfactual lens harness`: `selectLensCounterfactualSeed` tries seeds 2, 3 and 1 through `lensSeedProfitable` and uses seed 3 when none clears the floor; the committed artifact reports all three seeds unprofitable.
- `lat.md/scoring.md#NAV and counterfactual evidence`: the same story, with `LENS_COUNTERFACTUAL_SEEDS = ['2','3','1']` and fallback `'3'`.

## What the code does (source-verified)

`src/farmbench/runner/scenario-library.ts`:

- `LENS_COUNTERFACTUAL_SEEDS = ['2', '3', '1']`, `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'`.
- `lensSeedProfitable(seed)` runs `runScriptedFarmYears(seed, 1, 'dispatcher', undefined, { allFields: true })` and requires `score.profitable && score.profitCents > 0`; the promise is memoized in a module-level `Map` for the process lifetime.
- `selectLensCounterfactualSeed()` returns the first seed that is profitable, else seed 3.
- `runAllLensCounterfactuals(seed?)` and `runLensCounterfactual(lensId, seed?)` call the selector when no seed is given.
- `boundedLensCounterfactuals` in `scripts/check-reference-year.ts` also calls the selector, so even `--lenses 1` runs the three scripted years first.

## Consequence with the committed artifact

All three seeds are unprofitable, so the selector always returns `3`, which is exactly what the artifact records. The selection logic is correct; the naming and comments around it are not (see 03).
