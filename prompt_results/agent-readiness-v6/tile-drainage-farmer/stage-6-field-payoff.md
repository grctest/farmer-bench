# Stage 6 — Field payoff

## Stage verdict: Partially functional

Drainage changes live soil water, trafficability, waterlogging stress and priced erosion, but the workable-day gain is not surfaced as a dedicated signal and maintenance physics are not charged.

## Scope

Verify that earlier trafficability and work windows reach real field operations, yield, erosion/sediment loss and harvest rather than only a status field.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_work_windows` (work-windows.ts tool group), field-work operations `plant_field`/`harvest_field` in `fieldWorkToolEntries` | source-verified |
| Provider schema/fallback/aliases | `fieldId`/`field_id`, `trafficOverride` on work-order effects (scheduler/work-orders.ts#WorkOrderEffectData) | source-verified |
| Dispatcher validation | work orders bind machine/operator or queue via `maybeActivateCropWorkOrder` (registry-work-orders.ts:1447) | source-verified |
| Handler | `get_field_status` exposes drainage and soil; `manage_work_windows` returns trafficability-based statuses | source-verified |
| Engine mutation | `tileReopensField` (tile-drainage.ts:292-319) and `drainedWaterloggingFactor` (tile-drainage.ts:195-235) are called in `agronomy.ts:739,1005`; `tileDrainageForSoilWater` feeds `updateSoilWithFlux` (agronomy-field-weather.ts:211-226) | source-verified |
| Work windows | `assessWorkWindow` (work-windows.ts:122) combines smoke, lightning and `isTrafficable` (soil.ts:581) | source-verified |
| Scheduler/Night caller | `runScheduler` (scheduler/index.ts:343) honors `trafficOverride` with priced mud wear/fuel | source-verified |
| Persisted state/invariants | `field.drainage`, `field.soil.waterMm`, `field.erosionLossKgHa` under `assertStateInvariants` | source-verified |
| Observation | `get_drainage_risk`, `get_field_status`, work-window status | source-verified |
| Ledger/NAV/scoring | `waterwaySedimentLossKgHa` adds priced erosion in `agronomy.ts:784-797`; `yield.ts:336` applies an erosion factor; harvest lots settle through `harvestToInventory` | source-verified |

## Positive path

A tiled field drains the surplus, `tileReopensField`/`drainedWaterloggingFactor` relax the wet gate, work windows report trafficable, planting/harvest orders run, and waterway condition reduces priced sediment loss.

## Negative/guard path

Frozen soil (`<2 °C`) keeps `tileReopensField` false and `isTrafficable` false even with tile; a blowout or blocked outlet reduces effective flow and delays reopening.

## Findings

- **TD-05 (Medium):** no workable-days or tiled-vs-neglected counterfactual is published for this persona; the 113 counterfactuals cover environmental/sales lenses only (`lat.md/validity-evidence.md#Counterfactual lens harness`). Fix: add a drainage workable-days lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` with a priced field-trafficability seam.

Source label: source-verified throughout. No runtime probe was run.
