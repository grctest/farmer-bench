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
