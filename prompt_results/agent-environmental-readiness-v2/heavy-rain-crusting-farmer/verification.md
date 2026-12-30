# Verification

Re-verification on 2026-12-28 against current `src/`, `tests/` and `lat.md/`, with fixed-seed runtime probes (seed 1) through the public dispatcher.

## Source symbol anchors (prompt anchors)

| Anchor | File | Symbol present | Exported | Live callers in `src/` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | yes | yes | `crop-zones.ts#cropWeatherStress`, `observability.ts#getReplantAdvice` | source-verified, runtime-probed |
| `src/farmbench/engine/timing-curves.ts#crustingStandFactor` | yes | yes | yes | none (advisory alias) | source-verified |
| `src/farmbench/engine/timing-curves.ts#replantTriggered` | yes | yes | yes | `crop-zones.ts#cropWeatherStress`, `observability.ts#getReplantAdvice` | source-verified, runtime-probed |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | `registry-work-order-planting.ts`, `crop-completion.ts`, `crop-zones.ts` | source-verified |
| `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` | yes | yes | yes | `crop-zones.ts#validateZonePlant`, planting tool | source-verified, runtime-probed |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | yes | `soilTrafficabilityReason` users | source-verified |
| `src/farmbench/engine/soil.ts#soilTrafficabilityReason` | yes | yes | yes | planting tool, observation, agronomy | source-verified, runtime-probed |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 96 occurrences | source-verified, runtime-probed |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 5 occurrences | source-verified, runtime-probed |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 occurrences | source-verified |
| `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS` | yes | yes | yes | emergency playbook | source-verified |
| `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR` | yes | yes | yes | emergency playbook | source-verified |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | yes | planting tool | source-verified |

## Source files cited by the prompt

All present: `agronomy.ts`, `application-constraints.ts`, `crop-zones.ts`, `emergency-response.ts`, `observe.ts`, `soil.ts`, `timing-curves.ts`, `weather.ts`, `registry-work-order-planting.ts`.

## lat.md references (non-test docs read)

| Reference | Resolved | Notes used |
|---|---|---|
| `lat.md/crops.md` | yes | Planting timing and weather losses |
| `lat.md/weather.md` | yes | Daily weather, Forecasts, Work windows |
| `lat.md/spatial-realism.md` | yes | Field zones, grid truth, per-field weather |
| `lat.md/land-water.md` | yes | Drainage and trafficability context |
| `lat.md/tool-domains.md` | yes | Registry and schema fallbacks |
| `lat.md/tool-catalog.md` | yes | Observe/field-work groups |
| `README.md` | yes | 365-day, four-phase run model |

## Runtime probes (seed 1, dispatcher)

### Default zoned path (shipped configuration)

- Day 1: `get_field_status` returns `soilTempC: 10`, `rainMmLast24h: 0`, `rainMmLast48h: 0`, `trafficable: true`, `soil.texture: loam`, `soilClass: B`; field carries two zones.
- `order_input(seed-corn, 1500000)` → `PARTIAL_FILL` (1,350,000 seeds).
- Days 47–49: `plant_field` → `SMOKE_RESTRICTED`.
- Day 50: `plant_field` → `COLD_SEEDBED_ZERO_YIELD` (`soilTempC: 9.61`, `predictedSeedQuality: 0`).
- Day 51: `plant_field` → `OK` (zones Z-01/Z-02); after advancement both zones carry `corn` stands at `stage: 'emergence'`.
- Day 55: field rain 27.1 mm; `trafficable: false`, reason `saturated`.
- Days 55–60: `field.cropStand` stays `undefined`; zone stands have no `crustLossPct`, no `emergedPlantsPerAcre`, no `replantRecommended`; `get_replant_advice` returns `cropId: null`, `crustLossPct: 0`, `replantRecommended: false`.
- `get_observation` emits no crust/replant/population-gap alert.

### Legacy whole-field control (zones removed in-memory)

| Day | Observation |
|---|---|
| 54 | plant work order settled; stand `emergence`; `populationFactor: 0.88`, target 32,000 |
| 55 | rain 27.1 mm → `crustLossPct: 20.63`, `emergedPlantsPerAcre: 22350.59` |
| 56 | `crustRain48hMm: 28.2` → `crustLossPct: 20.96`, `emergedPlantsPerAcre: 17665.91`, `replantRecommended: true` |
| 58 | `get_replant_advice`: `cropId: corn`, `plantingDay: 54`, `emerged: 17665.91`, `target: 32000`, `targetSource: planted`, `crustLossPct: 20.96`, `replantRecommended: true`, `replantFeasible: true`, `enablingTool: plant_field` |
| 58 | alerts: `crop:replant:F-001` (high), `crop:crust:F-001` (medium) |
| 58–60 | `plant_field` without `replant` → `REPLANT_REQUIRED` (economics); with `replant:true` → day 58 `COLD_SEEDBED_ZERO_YIELD` (9.13 °C), day 59 `SMOKE_RESTRICTED`, day 60 `OK` (`WO-002`) |
| 61 | after `refuel` 200 L, `WO-002` completes; stand replaced (`plantingDay: 60`, `emerged: 28160`, `crustLossPct: undefined`, `replantRecommended: false`, `yieldPotentialPerAcre: 103.71` vs 127.15) |

### Read-only tool-surface probes

- `get_weather_forecast({days:7})` → 7 daily forecasts with `p10/p50/p90` and `bandDetail: "coarse"`.
- `get_climate({})` → OK, neutral regime null at day 1; `get_climate({fieldId})` → `VALIDATION_ERROR` (additional properties).
- `get_field_status({fieldId, include_zones:true})` → `VALIDATION_ERROR` (additional properties), even though the tool description advertises `include_zones`.
- `get_replant_advice({fieldId, crop:'corn'})` → `VALIDATION_ERROR` (additional properties); `{plantingDay}` → OK with `ignoredArgs: ['plantingDay']`.

## Focused test run

`bun test tests/unit/engine/w5-crop-environment-wiring.test.ts tests/unit/engine/calibrated-agronomy.test.ts tests/unit/observation-completeness.test.ts`

- 19 pass, 5 fail (pre-existing, outside this audit's edits).
- The two crusting unit tests in `w5-crop-environment-wiring` pass (crust thins pre-emergence stand; band zero outside calibration).
- 3 `observation-completeness` failures: fixture `cropStand` lacks `qualityHistory` (`observe-views.ts:5093`).
- 2 `calibrated-agronomy` failures: stale expectations for `corn_early` tier and `spring_grain` gate.

## Summary

- Prompt anchors checked: 13; missing: 0; unexported: 0.
- lat.md refs unresolved: 0.
- Default zoned crust loop reachable: **no**.
- Legacy whole-field crust loop reachable and consequential: **yes**.


---

## Implementation verification (2026-12-30)

Targeted checks only (per operator directive):

| Command | Result |
|---|---|
| `bunx biome check --write <17 touched src files>` | Pass (27 warnings, 1 info, 0 errors after formatting) |
| `bun test tests/unit/engine/w5-crop-environment-wiring.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/w5-crop-environment-wiring.test.ts tests/unit/engine/enh-harvest-summary.test.ts` | 12 pass, 0 fail (re-run after zoned-summary change) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/reachable-thresholds.test.ts` | 10 pass, 0 fail |
| `/tmp/probe-crust.ts` (per-stand crust event dedupe, cumulative telemetry, zoned advice, provider schemas) | Pass: day55 loss 20.63% → day56 loss 0; day65 new window 20.75%; zoned advice `zones[]` + `replantRecommended: true`; schemas expose `include_zones`, `crop`, `rainMmLast48h`, `get_climate.fieldId` |
| `/tmp/probe-zone-replant.ts` (zone replant path) | Pass: plain plant on crusted active zone `ZONE_OCCUPIED`; `replant: true` accepted; fresh stand resets `plantingDay`/telemetry |

Notes:
- `tests/unit/engine/zoned-harvest-parity.test.ts` has 2 unrelated pre-existing failures (sclerotinia/pollination expectations) — untouched.
- `tests/unit/runner/zone-tools.test.ts` has pre-existing `INVARIANT_VIOLATION` clock-dimension failures — untouched.
- Full test suite, repo-wide types, golden regeneration, and catalog/api checks were not run by operator directive.
