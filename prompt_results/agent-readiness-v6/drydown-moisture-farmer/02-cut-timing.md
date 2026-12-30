# Stage 2 — Cut timing

Goal: `harvest_field` (`*`) on a mature, trafficable field; trace humidity/calibrated dry-down, moisture-coupled loss, soybean shatter, delay, grade and the harvested lot, and verify caller settings cannot replace persisted weather/lot truth.

Evidence basis: `source-verified`. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Public surface

| Tool | Order / domain | Phase | Schema | Registration symbol |
|---|---|---|---|---|
| `harvest_field` | 17 / `field_work` | `*` | `schemaWithExtraArgs('harvest_field', ...)` — zone scope, `headerId`/`header`, combine settings (`cylinderConcaveMm 0-30`, `fanRpm 400-1500`, `groundSpeedKph 2-12`, `rotorSpeedRpm`, `sieveOpeningMm`), `mismatchOverride`, `frostOverride`, `forecastMinC`, `use` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| `activate_work_order` | 12 / `scheduler` | `*` | binds machine/operator | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` |
| `start_work_order` | scheduler | `*` | drives an order to completion | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` |

## Gate evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — single entry, `field_work` domain, phase `*`, closed schema admits every documented setting | `fieldWorkToolEntries`; `REQUIRED_TOOL_ARGS.harvest_field = [['field_id','fieldId']]` (`src/farmbench/tools/registry.ts`) |
| Reachable | Pass — requires a mature stand (settlement throws before maturity), trafficable soil and an open work window | `applyHarvestCompletion` maturity throw; `workWindowBlock(state, fieldId, 'harvest', trafficOverride)` in `fieldWorkToolEntries` |
| Executed | Pass — `createHarvestWorkOrder` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder`; completion via `applyCropWorkOrderCompletion` → `applyHarvestCompletion` | `src/farmbench/tools/registry-work-order-harvest.ts`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Effective — dry-down | Pass — `estimateHarvestMoisture` derives the weather series from `weatherForRunDay` (persisted seed + clock + climate) from maturity day to harvest day; corn uses `calibratedDrydownRatePctPerDay` and humidity VPD; soybean adds `soybeanEmcMoisturePct` | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct`; `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN` |
| Effective — moisture-coupled loss | Pass — `moistureCoupledHarvestLossPct` adds 0.4 pts/pt above safe, 0.5/pt below dry-shatter (disabled at harvest so shatter is counted once) and 0.3/day delay, bounded 0–100 | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`; call site `applyHarvestCompletion` |
| Effective — soybean shatter | Pass — `soybeanShatterBushelsPerAcre` at 0.5 bu/ac per point below 11% moisture, capped at 50% of biological yield by `harvestShatterFactor` | `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`; `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` |
| Effective — grade | Pass — `harvestGradeForCrop` (crop test-weight band) is one input to `worstGrade` with moisture, disease, sprout, cracked, malting and PHI labels | `src/farmbench/engine/harvest.ts#harvestGrade`; `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` |
| Effective — lot | Pass — `harvestToInventory` mints `L-<order.id>` with integer `quantity`, `moisturePct`, `testWeight`, `grade`, `valueCents = quantity × valueCentsPerUnit` | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Caller cannot replace weather/lot truth | Pass for moisture: completion re-derives weather from the seed; it never reads a caller moisture/forecast; the frost gate ignores caller forecast (`harvestFrostOutcome`). **Drift:** `forecastMinC` is advertised in the schema but ignored → DD-05 (Low) | `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` |
| Observable | Pass — `get_field_status` publishes `predictedHarvestMoisture`, `harvestWindowRunDays`, `trafficabilityReason`; harvest summary persisted | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` |
| Settled / durable | Pass — ledger post in `postHarvestLedger`; lot added to `state.inventory`; invariant `assertHarvestSummaryState` | `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger`; `src/farmbench/engine/state/invariants.ts` |
| Repeatable | Pass — deterministic given seed + work order | `weatherForRunDay` |

## Complete trace

1. `harvest_field` handler: `workWindowBlock` refuses a closed harvest window (`WORK_WINDOW_CLOSED` with reason code and enabling tool), then `createHarvestWorkOrder`.
2. `harvestFrostOutcome` derives the forecast minimum from `dailyWeather(seed, day)` (never from input).
3. Work order is created proposed; with `machine_id`/`operator` it activates immediately (`maybeActivateCropWorkOrder` → `activateOperationWorkOrder` re-derives capacity from state).
4. Scheduler advances the order; on completion `applyCropWorkOrderCompletion` routes `harvest_crop` to `applyHarvestCompletion`.
5. `applyHarvestCompletion`: `BIN_FULL` pre-check → `estimateHarvestMoisture` → `moistureCoupledHarvestLossPct` → `harvestShatterFactor` → `harvestedYield` → `settleCropNutrientsAtHarvest` → `harvestQualityOverlay` → `harvestGrade` → `harvestToInventory` → `withWetHoldingClockAtHarvest`.
6. `postHarvestLedger` posts harvest cost; lot is appended to `state.inventory` (grain lot last); `upsertHarvestSummary` records the year recap.
7. Observation: `get_field_status` projects the same helpers through `harvestExplainView`; the lot is immediately readable by `get_inventory` and `get_storage_status`.

## Stage verdict

**Partially functional** (source-verified). Cut timing, dry-down, loss, shatter, grade and lot creation are all wired to persisted weather and effective. One Low schema/document drift (DD-05) and the downstream drying fee unit defect (DD-01) affect the economics of the harvested lot, not the harvest itself.
