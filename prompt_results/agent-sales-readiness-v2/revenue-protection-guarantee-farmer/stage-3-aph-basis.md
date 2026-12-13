# Stage 3 - APH basis

Question: does `aphYieldFromHistory` average documented years and short histories without
letting a caller inflate the guarantee?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Caller APH | `enroll_insurance` `aph` | ignored + echoed | `src/farmbench/tools/registry/insurance.ts:344-349` | source-verified |
| History source | harvest log of past years | `harvestYieldsBefore(state, crop, yearIndex)` | `src/farmbench/engine/insurance-engine.ts:482-504`; `src/farmbench/tools/registry/insurance.ts:364-368` | source-verified |
| APH derivation | ≥4 history years | `aphYieldFromHistory(historyYields, { replacementYield })` | `src/farmbench/tools/registry/insurance.ts:369-374` | source-verified |
| Short history | 1-3 years | falls back to `profile.aphBuPerAcre` (no backfill) | `src/farmbench/tools/registry/insurance.ts:369-374` | source-verified |
| Helper contract | last 4-10 years, backfill with replacement | `aphYieldFromHistory` | `src/farmbench/engine/insurance-engine.ts:436-474` | source-verified |
| Provenance stamp | `aphHistoryYears` | `Math.min(historyYields.length, 10)` | `src/farmbench/tools/registry/insurance.ts:403-405` | source-verified |
| Current-year exclusion | history only from earlier years | `entry.yearIndex >= yearIndex` skipped | `src/farmbench/engine/insurance-engine.ts:487-490` | source-verified |

## What works

- A caller cannot inflate the guarantee: the `aph` argument is ignored, and APH is derived
  from persisted harvest history or the catalog row.
- History is computed per crop-year from `harvestLog` (`bushels / acres`), only for years
  strictly before the current one, so the current crop cannot set its own APH.
- With four or more years, the helper averages the most recent ten and backfills to the
  four-year minimum with the catalog APH as replacement yield
  (`src/farmbench/engine/insurance-engine.ts:455-473`).

## What is broken or missing

- **The short-history branch is unreachable from the live caller.** The registry only
  calls `aphYieldFromHistory` when `historyYields.length >= 4`
  (`src/farmbench/tools/registry/insurance.ts:369-374`); with 1-3 years it silently uses
  the catalog constant. The documented backfill for short histories
  (`replacementYield` while `filled.length < minimumYears`) therefore never runs in the
  game, and a farm with three real years gets the same APH as a farm with none.
- **APH history is not really persisted.** The policy stores only the count
  (`aphHistoryYears`); the yields themselves stay in `harvestLog`. That is acceptable as
  provenance but the status readout publishes an empty `aphHistory`
  (`src/farmbench/tools/registry/observe.ts:1282`), so an agent cannot audit which years
  drove its guarantee.
- **No APH cap or floor.** `aphYieldFromHistory` averages without bounding the result to a
  catalog ceiling, so an unusually good history raises the guarantee above the crop
  profile. This is arguably correct APH behaviour, but it means the profile's `aphBuPerAcre`
  is not an upper bound and the status note (stage 1) is misleading.

## Verdict for this stage

Partially functional: caller inflation is closed and the ≥4-year path works, but the
documented short-history behaviour is dead in the live path and history provenance is not
observable.

## Fixes

1. Always call `aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })`
   when `historyYields.length > 0`; keep the profile constant only for a farm with no
   history. The helper already validates and backfills.
2. Publish the per-year yields (or at least the year list) in `get_insurance_status`
   alongside `aphHistoryYears`.
3. Document the APH cap decision in `lat.md/information-programs.md#Insurance` if the
   profile is not intended as a ceiling.

## Regression scenarios

- Positive: three years of history 100/120/140 bu/ac at 80% coverage yields APH
  `(100+120+140+205)/4 = 141.25` (backfilled with the profile), not 205.
- Negative: a forged `aph: 9999` argument leaves APH, guarantee and premium unchanged and
  is echoed in `ignoredArgs`.
- Negative: current-year harvest entries never enter the APH average.
