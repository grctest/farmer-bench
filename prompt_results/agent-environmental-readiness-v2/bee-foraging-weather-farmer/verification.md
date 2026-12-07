# Verification

## Method

- Read the brief-named docs (`lat.md/weather.md`, `lat.md/livestock.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`) plus the root `README.md`; excluded tests/plans/deferred.
- Traced each stage against source with scoped `grep`/`glob` and targeted `read` in `src/farmbench/engine` and `src/farmbench/tools`.
- No code was modified.

## Evidence checked

| Claim | Evidence |
| --- | --- |
| Forage index is live | `src/farmbench/engine/bees.ts` calls `forageIndex` at the daily colony loop and contract settlement; `observe-views.ts` exposes it |
| Temperature bands ordered | `apiary-quality.ts` `FORAGE_MIN_BLOOM_TEMP_C = 12`, `FORAGE_OPTIMAL_MAX_TEMP_C = 32`, `FORAGE_MAX_BLOOM_TEMP_C = 35` |
| Weather multiplies honey gain | `bees.ts#updateColony` (`nectarFlow * ... * forageWeather`) |
| `forageWeatherFactor` suppresses | `bees.ts#forageWeatherFactor` rain/wind/temperature terms |
| Pollination path | `agronomy-field-weather.ts#canonicalPollinationFactor` (live); `agronomy.ts#pollinationForageWeather` (no caller) |
| Grade not weather-driven | `apiary-quality.ts#honeyGrade` input shape |
| Harvest actions exist | `apiary-quality.ts#harvestCapacity`, `tools/livestock/registry-apiary-harvest.ts` |

## Not verified (requires execution)

`bash` is disallowed in this run, so no 365-day fixed-seed run was executed and no honey/pollination/NAV deltas were measured. The stage-7 comparison is a reasoned test plan.

## Confidence

High for wiring, band values and the dead-helper finding (directly read/grepped). Medium for magnitude of the profit edge, which was not measured.
