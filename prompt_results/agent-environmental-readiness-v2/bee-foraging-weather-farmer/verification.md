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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified, no runtime):

- M1: `pollinationForageWeather` occurs only at `agronomy.ts:403-407`; live path is
  `agronomy-field-weather.ts:8-28`.
- M2: `honeyGrade` inputs (`apiary-quality.ts:128-180`) and `honeyGradeFromHiveState` (`:691-709`)
  have no weather input.
- L1: `tempScore` floor 0.2 outside 12-35 C (`apiary-quality.ts:421-427`).
- L2: `forageIndex` tMax-based vs `forageWeatherFactor` mean-based (`bees.ts:743-747`).
- L3: comment says 38 C (`apiary-quality.ts:39-40`) while `FORAGE_MAX_BLOOM_TEMP_C = 35` (`:36`).
- NEW-01: readout bloom authority `observe-views.ts:2801-2814` vs loop `bees.ts:1165-1208`.

Not re-verified: 365-day honey/pollination economics (runtime not re-probed; fixed setup would be
seed 42, current ruleset, "standard diversified farm", 365 days).

Queries used: `pollinationForageWeather`; `forageWeatherFactor\(|forageIndex\(`;
`FORAGE_MIN_BLOOM_TEMP_C|FORAGE_OPTIMAL_MAX_TEMP_C|FORAGE_MAX_BLOOM_TEMP_C|export function forageIndex|export function honeyGrade`;
`export function apiaryBloomActive|export function bloomBonusForField`.

Evidence classes: 6 source-verified (5 confirmed, 1 new); 0 committed-artifact; 0 runtime-probed;
0 historical.
