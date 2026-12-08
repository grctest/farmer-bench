# Verification

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**: this audit was limited to read/grep/glob/write; no `bun test`, dispatcher probe, model provider or lat CLI was run.

## What was verified (source-verified)

- Legacy scalar and grid kernel both call `burnFactorsForSoil`: `crop-nutrients.ts:287`, `spatial/kernels.ts:155`.
- The burn constants live in one module: `spatial-nutrients-spray-health.ts:77-106`.
- Per-cell nutrient quality accumulates into `runningDayQ.nutrient` and closes to `qDay` at Night: `grid-tick.ts:839-851`, `969-973`.
- `qDay` reaches harvest settlement and zone NAV: `crop-completion-harvest.ts:426`, `realism/zone-nav.ts:54-68`.
- `workedFraction` caps applied rate: `spatial-nutrients-spray-health.ts:492-508`, `crop-zone-commit.ts:676-738`.
- No live caller for `spatialNutrientSprayThresholdTable`, `qDayForCell` or `bufferMaskBlocked`.

## What was not verified

- Actual 365-day dispatcher behaviour (no probe authorised).
- Whether a `--seed 1`/42 half-field 2x pass differs from a whole-field 1x pass in realized yield.
- Runtime values of `qDayByZone` after a burn.

## Queries used

- `grep -rn "burnFactorsForSoil|spatialNutrientSprayThresholdTable|applyFertilizerToZones|...` over `src/farmbench`
- `grep "workedFraction"` over `src/farmbench`
- `grep "gridQuality|qDayByZone|nutrientQByZone"` over `src/farmbench`
- `grep "cellM"` over `src/farmbench/tools`

## Evidence summary

| Claim | Class |
| --- | --- |
| Burn magnitudes single-sourced | source-verified |
| Threshold table uncalled | source-verified (grep) |
| Application/grid store disconnect | source-verified |
| Uptake result discarded | source-verified |
| Roll-up dilution | source-verified |
| qDay → NAV settlement | source-verified |

## Verdict

Partially functional. Threshold parity holds for N and spray; P/K is intentionally recalibrated. The end-to-end "agent pass causes local burn" loop is not functional from source evidence, and the no-mean-dilution guarantee is not met at the zone roll-up.

## Enhancement pass

Re-verified all findings against the current tree (no runtime probe; bash not used).

- **Re-verified:** P1-H1 (`grid-tick.ts:335-346,444-453`; `crop-zone-commit.ts:871-886`; no `zoneSoils` reader under `engine/spatial/`), P1-H2 (`kernels.ts:163-175`; `grid-tick.ts:740-764`), P1-M1 (`spatial-nutrients-spray-health.ts:1208-1217`; `layers.ts:129`; `grid-tick.ts:956-986`), P1-M2/P1-M3 (grep: definition-only), P1-M4 (`grid-tick.ts:194,1164`; `tools/registry/grid.ts:104-120`), P1-L1 (`grid-tick.ts:328-332`; `spatial-realism.md:5`), P1-L2 (`src/farmbench/catalog/data/realism/calibration.json:32-33`).
- **Corrected:** P1-L2 path and scope (also N slope 0.2 and P/K 10x/2000 vs code 0.25 and 25x/1500).
- **New:** NEW-01 - M/A/E stats report `fieldQDay: 1` and empty `qDayByZone` (`grid-tick.ts:1254-1267`; `tools/registry/grid.ts:117-118`).
- **Could not re-verify:** actual 365-day burn values, and whether a half-field 2x pass differs from whole-field 1x in realized yield; runtime not re-probed.
- **Queries used:** `zoneSoils` over `src/farmbench` and `engine/spatial`; `spatialNutrientSprayThresholdTable|qDayForCell|qDayRollup`; `nutrientQByZone`; `N_BURN_RATIO_TRIGGER|PK_BURN_RATIO_TRIGGER|...`; `coverageCappedRate`; `zoneWorkedFraction`; reads of `grid-tick.ts:150-270,290-510,505-705,700-880,879-1018,1020-1130,1120-1300`, `kernels.ts:120-200,255-313`, `spatial-nutrients-spray-health.ts:1155-1234`, `crop-zone-commit.ts:780-900`, `layers.ts:118-142`, `tools/registry/grid.ts:40-160`, `lat.md/spatial-realism.md`, `spatial-internals.md`.
- **Evidence classes:** 8 original (1 corrected) + 1 new finding source-verified; P1-L2 committed-artifact; 0 runtime-probed; 0 historical.
