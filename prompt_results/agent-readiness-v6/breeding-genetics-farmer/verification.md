# Verification

## What was verified

- `selectMatings`, `selectionIndex`, `inbreedingCoefficient`, `pedigreeInbreedingPct`,
  `resolveCalvingGenetics`, `geneticsBookValueAdjustment`, `dairyPeakYieldKgForHerd`,
  `projectHerdStructure` and `replacementPressureView` were read in
  `src/farmbench/engine/livestock-genetics.ts`.
- Caller gestation input is ignored: `gestationDays` and `sireBirthWeightKg` are echoed in
  `ignoredBreedingArgs` and gestation comes from `BREEDING_WINDOWS`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:245-252`).
- `advancedReproductionAlerts` now includes `enablingTool`
  (`src/farmbench/engine/advanced-reproduction.ts:515-523`), resolving the prior BG-16 lead.
- Ledger caps are documented in `lat.md/livestock-systems.md#Genetics and breeding`
  (`GENETICS_LEDGER_CAP` = 400, `PEDIGREE_DEPTH_CAP` = 4, inbreeding default 6.25).

## What was not verified

- No fixed-seed 365-day dispatcher run; runtime is **not re-probed**.
- One-year profitability and whether genetic gain settles inside 365 days are **not
  established**.
- I did not run `bun test`, the check chain, a model provider or the lat CLI.

## Queries used

- `grep "gestationDays|gestation_days|breedLivestock" src/farmbench` (include `*.ts`)
- `grep "advancedReproductionAlerts" src/farmbench/engine/advanced-reproduction.ts`
- `grep "enablingTool|advancedReproductionAlerts|gestation" advanced-reproduction.ts`
- Direct reads of `lat.md/livestock-systems.md`, `src/farmbench/engine/livestock-genetics.ts`,
  `registry-livestock-husbandry.ts` (breed slice) and `advanced-reproduction.ts` (alerts).

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all gates and 4 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: not re-probed.
