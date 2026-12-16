# Stage 2 - Reference run

## Does `scripts/reference-year.ts` from a committed seed produce a readable artifact with those fields?

**source-verified.** `scripts/reference-year-common.ts` pins the inputs:

- `REFERENCE_SEEDS = ['1', '2', '3']` (line 8)
- `REFERENCE_OUTPUT = docs/reference/scripted-year-baseline.json` (lines 9-17)
- `computeReferenceAttempts()` runs `runScriptedFarmYears(seed, 1, 'dispatcher',
  undefined, { allFields: true })` for each seed and records outcome, opening and
  terminal NAV, profit, `profitable`, `harvestedCropLots` and `finalHash`
  (lines 22-59).

`scripts/reference-year.ts` is the generator; `referenceYears()` is fixed at one
365-day year. The artifact is a committed JSON file, so the fields are readable.

## Caveat

`computeReferenceAttempts` recomputes from the live driver; it does not read the
committed attempt rows. That is the right direction for a drift check - the
committed file is the claim, the fresh run is the truth - but it means the
"reference run" is a full dispatcher year per invocation, which is why the
partial `--seeds`/`--lenses` modes exist (`lat.md/scripts-and-tooling.md`
"Reference-year partial checks").
