# Stage 3 — Operation

## Stage verdict: Partially functional

Outlet, block and unblock settings reach real soil-water physics through the live agronomy night path, but the published `drainageNightEffects` seam is not the production caller.

## Scope

Verify `manage_water_ops action=outlet|block|unblock` and the live agronomy soil-water path: controlled-drainage retention, actual drainage, trafficability and Night effects rather than stored settings alone.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_water_ops` water `M/A/E`, `action:'manage_water'`, one entry (water-operations.ts:23-31) | source-verified |
| Provider schema/fallback/aliases | `action`/`verb`, `mode`, `fieldId`/`field_id`, `herdId`/`herd_id` in fallback keys; handler accepts `free|controlled` | source-verified |
| Dispatcher validation | schema validation and phase gating in `invokeToolCore` (dispatcher.ts:881-1035) | source-verified |
| Handler | `outlet` validates mode then calls `setDrainageOutlet`; `block`/`unblock` call `setDrainageBlocked` with boolean (water-operations.ts:117-153) | source-verified |
| Engine mutation | `setDrainageOutlet` writes `outletControl`/`outletSetDay` with `NOT_FOUND` + `enablingTool:'install_tile'` when no tile (water-operations.ts:319-355); `setDrainageBlocked` writes `outletBlocked` (water-operations.ts:359-388) | source-verified |
| Engine effect | `controlledDrainageRetention` yields 0.35–0.6 retention (water-operations.ts:392-405); `outletControlFactor` and `effectiveDrainageCoefficientMmPerDay` scale flow (tile-drainage.ts:6-16, 119-135); `tileDrainageForSoilWater` feeds `updateSoilWithFlux` (agronomy-field-weather.ts:207-226) | source-verified |
| Scheduler/Night caller | `settleFieldWeatherAndSoil` runs each field each tick; `drainageNightEffects` has no production caller | source-verified |
| Persisted state/invariants | `outletControl`, `outletSetDay`, `outletBlocked` on `field.drainage`; fractions validated by `assertFieldDrainage` | source-verified |
| Observation | `manage_water_ops action=status` lists `outlets` with `setDay` (water-operations.ts:169-177); `get_drainage_status` reports effective mm/day | source-verified |
| Ledger/NAV/scoring | no direct cash entry; soil water changes water-stress yield factors in `yield.ts` | source-verified |

## Positive path

After tile installation, `action=outlet,mode=controlled` writes the setting; the night soil pass reduces effective drainage by retention, changes `soil.waterMm` through `updateSoilWithFlux`, and the revised WFPS feeds `drainedWaterloggingFactor` in `agronomy.ts:1005`.

## Negative/guard path

Unknown field returns `UNKNOWN_FIELD`; an untilled field returns `NOT_FOUND` with `enablingTool:'install_tile'` and no mutation; invalid mode returns `VALIDATION_ERROR`.

## Findings

- **TD-03 (Medium, also stage 5/7):** `drainageNightEffects` (tile-drainage.ts:623-657) is a pure published seam with no caller; `tileDrainageForSoilWater` is instead called directly by `settleFieldWeatherAndSoil` (agronomy-field-weather.ts:214). Fix: call `drainageNightEffects` from the live night soil/upkeep pass or reclassify the helper as advisory in `lat.md/land-water.md#Drainage`.

Source label: source-verified throughout. No runtime probe was run.
