# Stages — gate summary

Scope: `prompts/plan-prompt/sensor-01-soil-moisture-probe.md`. All rows are `source-verified` on 2026-12-29; no fixed-seed dispatcher probe was executed.

## Gate matrix

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1. Catalog identity and acquisition | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| 2. Install and binding | PASS | PASS | PASS | PARTIAL (coverage acres unenforced) | PARTIAL (no drift/accuracy in `get_sensors`) | PASS | PASS |
| 3. Honest error band | PASS | PASS | PASS | FAIL (exact truth public in default observability) | PARTIAL (drift only via `irrigationAdvice` + notice) | PASS | PASS |
| 4. Decision reach | PASS | PASS | PASS | PARTIAL (advice not consequential) | PASS (rejection sentences + enabling tool) | PASS | PASS |
| 5. Settlement and recurrence | PASS | PASS | PASS | FAIL (economic value ≈ 0) | PASS | PASS | PASS |

## Public surface exercised by this entity

| Tool | Domains / phase | Registry | Handler | Status |
|---|---|---|---|---|
| `buy_sensor` | observe / `*` | `infoEconomyToolEntries` order 79 | `info-economy.ts` buy_sensor invoke | provider-visible |
| `get_sensors` | observe / `*` | `infoEconomyToolEntries` order 79.5 | `info-economy.ts` get_sensors invoke | provider-visible |
| `schedule_irrigation` | field_work / `M/A/E` | `crop-animal-expansion.ts` order 146.5 | `createIrrigateWorkOrder` + `assertIrrigationOrderGates` | provider-visible |
| `irrigate_field` | field_work / `M/A/E` | `registry-work-orders.ts` order ~146 | `createIrrigateWorkOrder` | provider-visible |
| `recalibrate_sensor` | observe / `M/A/E` | `machinery-repair.ts` order 46.75 | `sensorRecalibrationAction` → `recalibrateSensor` | provider-visible |
| `get_observation` | observe / `*` | `observe.ts` observeToolEntries | `buildObservation` → `projectFieldBlocks` | provider-visible |
| `get_field_status` | observe / `*` | `observability.ts` | field block projection | provider-visible |

## Traced loop (single line)

`buy_sensor` (catalog row, 24,000¢, 1.5 h) → `createInstalledSensor` → `info.sensors` + `state.sensors` → `sensorIrrigationAdvice` (`moistureNoiseMultiplier` ← `publishedSensorNoiseMultiplier` + drift/accuracy/expiry) → `schedule_irrigation` → `createIrrigateWorkOrder` → `assertIrrigationOrderGates` → scheduler completion → `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` → `settleVariableIrrigation` + `postLedgerEntry` (utilities/cash) → `field.soil.waterMm`, `field.vriSettlement`, `water.rights[].usedMl`, `water.irrigationEvents` → NAV via `sensorCapitalCents` (once).
