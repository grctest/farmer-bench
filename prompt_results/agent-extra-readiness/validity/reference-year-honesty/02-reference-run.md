# Stage 2 - Reference run

Does `scripts/reference-year.ts` from a committed seed produce a readable artifact containing the required fields?

## Trace

`bun run reference:year` -> `scripts/reference-year.ts`:

1. `computeReferenceAttempts()` (`scripts/reference-year-common.ts:22-59`) runs `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })` for each of `REFERENCE_SEEDS = ['1','2','3']` (`:7`) and records `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `profitable`, `harvestedCropLots`, `finalHash` (`:47-56`).
2. `runAllLensCounterfactuals()` -> `publishLensCounterfactual` for all 120 lenses (`reference-year.ts:25-27`).
3. `runSalesMechanicScenario` for all 12 scenarios (`:29-46`).
4. Bands and metadata are attached (`:48-69`) and the JSON is written to `docs/reference/scripted-year-baseline.json` (`:71-72`).

## What works

- The generator uses the same `computeReferenceAttempts` as the checker, so regeneration and verification share one numerical source.
- The committed artifact contains every required field: `attempts` with `finalHash`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `profitable`, `harvestedCropLots`; plus `years: 1`, `days: 365`, 12 mechanic scenarios and 120 lens counterfactuals.
- The committed attempts are all `completed` and all unprofitable (`-23,045,970 / -27,508,202 / -16,597,981` cents), matching the README and `lat.md/validity-evidence.md` prose that the checker itself verifies (`check-reference-year.ts:224-245`).

## What is broken or missing for an agent

1. The generator is a script, not a public tool: `farmbench` has no reference command (`src/farmbench/cli.ts:20-67`), so an agent can only run it as `bun run reference:year`.
2. `referenceYears()` returns a hardcoded `1` (`reference-year-common.ts:17-19`) while the artifact records `years`; the checker trusts the artifact's `years` for the partial mode (`check-reference-year.ts:119`) but the full mode compares against the hardcoded 1. A multi-year reference cannot be expressed.
3. `harvestedCropLots` is 0 in every committed attempt, so the field is constant in the artifact (stage 5/6).

## How to fix

- Parameterize `referenceYears` (CLI flag or artifact round-trip) instead of a constant.
- Investigate the zero harvested-lot count: either the product-id filter at `src/farmbench/runner/scripted.ts:992-996` does not match harvested lot ids, or the driver genuinely harvests nothing despite requiring `harvestStarted`.

## Evidence class

Source-verified + committed artifact. Runtime not re-probed.
