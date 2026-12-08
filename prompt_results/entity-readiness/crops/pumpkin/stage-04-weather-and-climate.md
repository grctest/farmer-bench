# Stage 4 — Weather and climate: good and bad

**Stage question:** Do pumpkin GDD (10/32 °C, 1,100 °C-days), the soil-temperature gate, crusting, waterlogging, ET deficit, flowering heat, hail, frost and humidity/leaf wetness actually reach pumpkin yield, quality and alerts?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | weather and field tools registered |
| Reachable | PASS | source-verified | daily weather is exogenous state |
| Executed | PASS (source) | source-verified | agronomy pass advances GDD and stress |
| Effective | PARTIAL | source-verified | most stresses live; pumpkin has no Ky ET entry and no spray window |
| Observable & recoverable | PARTIAL | source-verified | frost/flowering forecast published; no drydown forecast |
| Settled & durable | PASS | source-verified | stress persists in stand telemetry |
| Repeatable & economical | PARTIAL | source-verified | deterministic by seed; no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| GDD basis and target | `src/farmbench/catalog/data/crops/pumpkin.json` (`gdd.base_c 10`, `upper_c 32`, `to_maturity_c_days 1100`) | source-verified | PASS |
| Fahrenheit degree-days scale by 1.8 (no ±32) | `src/farmbench/core/units.ts:168-180` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY`) | source-verified | PASS |
| Soil-temperature gate | `src/farmbench/engine/timing-curves.ts:126-133`, `:212` (`soilTemperatureGate`) | source-verified | PASS at 12 °C (prompt says 10 °C) |
| Post-plant crusting curve | `src/farmbench/engine/timing-curves.ts` (`crustingEmergenceLossFraction`, `crustingStandFactor`) | source-verified | PASS |
| Replant trigger for pumpkin | `src/farmbench/engine/timing-curves.ts:550-554` (`REPLANT_TRIGGERS.pumpkin`) | source-verified | PASS |
| Flowering heat rule | `src/farmbench/engine/timing-curves.ts:666-672`, `crop-zones.ts:1490-1491` | source-verified | PASS |
| Waterlogging stress | `src/farmbench/engine/yield.ts` (`waterloggingStressFactor`, onset 0.55 WFPS) | source-verified | PASS |
| ET-deficit Ky path for pumpkin | `src/farmbench/engine/yield.ts:195-215` (no `pumpkin` key), `:225-245` (`waterStressCropIdFor` has no pumpkin), `agronomy.ts:1944-1956` | source-verified | **GAP** |
| Frost escape projection published | `src/farmbench/engine/observability.ts:854-866`, `phenology.ts:60-95` | source-verified | PASS |
| Predicted flowering published | `src/farmbench/engine/observability.ts:675-680`, `phenology.ts:23-50` | source-verified | PASS |
| Pumpkin spray/disease window | `src/farmbench/engine/pests.ts:1250-1282` (no pumpkin entry) | source-verified | **GAP** |

## Trace

Seeded `dailyWeather` → agronomy per-tick pass (`gddForDay`, `effectiveGddForDay`, `advanceCropStandTick`) → stand `gddAccrued`, `stage`, stress telemetry (`crustLossPct`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`) → harvest quality overlay (frost injury, immature grade) → value/quantity factors → observation rows → no direct ledger posting → stand invariants.

## Source-verified specifics

- Pumpkin is in `FLOWERING_HEAT_RULES` at a 32 °C threshold, 3%/day loss, requiring two hot days (`timing-curves.ts:666-672`).
- Frost injury is a named pumpkin share with a grade ceiling (`crop-quality.ts:2117-2140`), consumed at harvest (`crop-completion-harvest.ts:678-686`).
- Replant threshold is 2,678 plants/ac against a 4,463 target, deadline day 155 (`timing-curves.ts:550-554`).

## Gaps

1. **No pumpkin entry in `WATER_STRESS_KY`.** `waterStressCropIdFor('pumpkin')` returns `undefined`, so `etWaterQualityFactor` returns the legacy generic water quality for both rainfed and irrigated cases and `waterStressKyDiagnostics` reports `ky: 0, kyStageFallback: true`. The catalog declares `water_sensitivity_peak: fruit set`, but no calibrated Ky stage consumes it. (Medium, PK-03.)
2. **No pumpkin `CROP_SPRAY_WINDOWS` rule.** Humidity and leaf-wetness hours feed generic infection pressure but no pumpkin fungicide window or spray alert exists. (Medium, PK-05.)
3. **No drydown/moisture forecast in `get_field_status`.** Frost risk is published; projected harvest moisture is not (see stage 8). (Medium, PK-04.) **Enhancement pass:** `predictedHarvestMoisture` is now published (`observability.ts:1151-1160`), but for produce it is the catalog fruit-water band, not a weather-driven drydown (`w3-read-tools.ts:147-164`); the gap is narrowed to "no weather response".
4. The prompt's 10 °C soil gate is stale: the published gate is 12 °C and is explicitly registered as a warm-cucurbit gate (`timing-curves.ts:126-133`, `work-order-planning.ts:238-243`). (Low, PK-07.)
