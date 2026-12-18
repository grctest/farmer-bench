# Stage 6 — Planting calendar: right, too early, too late

**Verdict: Partially functional** (Critical WW-01). Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Full window Aug 25–Oct 5, optimum Sep 1–20, final planting day 290 | `winter_wheat.json#planting.window/#optimal_window`; `engine/timing-curves.ts#PLANTING_SLOPES:60-67` (optimum day 253 = Sep 10), `#FINAL_PLANTING_DAYS:961` (`winter_wheat: 290` = Oct 17) | source-verified |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` live | `engine/timing-curves.ts#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`; harvested via `engine/yield.ts#yieldPotential` | source-verified |
| `soilTemperatureGate` live (4 °C for wheat) | `engine/timing-curves.ts#PLANTING_SLOPES[winter_wheat].minSoilTempC = 4`, `#calibratedPlantingSoilTempGate`, `#soilTemperatureGate` | source-verified |
| `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR` live (0.7 uninsured) | `engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `CONTRACT_FALLBACK_FACTOR` note | source-verified |
| Too-late reduces vernalization/tillering, winter survival, pushes harvest later | `engine/phenology.ts#effectiveGddForDay` (vernalization scaling); `engine/crop-kill-gates.ts#HAIL/…`; `engine/timing-curves.ts` late slope 0.005/day | source-verified |
| Replant rebinds seed/labour/machine | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (`replant` path, `:844`, `:857`); work-order capacity binding in `activateOperationWorkOrder` | source-verified |
| Insurance prevented-planting uses day-290 calendar | `engine/timing-curves.ts#FINAL_PLANTING_DAYS`; `engine/insurance.ts` (final-planting date consumer) | source-verified |
| **Planting-to-harvest span not representable in the scored horizon** | `harvest.year_offset = 1` → absolute 551–566; 365-day default horizon; `engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730` → WW-01 | source-verified |

## Complete trace

- **Public tool / action + schema:** `plant_field` (field_work, order 11), `schedule_plant` / work-order variants, `activate_work_order` (scheduler), `get_crop_guide` / `get_field_status` (disclosure). Args include `fieldId`, `cropId`, `acres`, `seedRate`/`targetPopulation`, `seedLotId`, `varietyId`, `plantingDate`, `zoneId/zones`; aliases normalized by `tools/registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry-work-order-planting.ts`, `tools/registry/scheduler.ts#schedulerToolEntries`.
- **Handler:** `tools/registry-work-order-planting.ts#createPlantingWorkOrder` validates population band (`catalog/seed-populations.ts#seedPopulationForCrop`), soil-temperature/frost gates, residual-herbicide wait (`engine/application-constraints.ts#carryoverPlantBackMet`), then binds or queues (`maybeActivateCropWorkOrder`).
- **Engine mutation:** `engine/crop-completion.ts#applyPlantCompletion` creates the stand via `engine/phenology.ts#createCropStand` with `vernalizationIncluded` for wheat (`engine/crop-zones.ts:556`), plants `plantingDay`/`plantingYear`, folds rotation/date/herbicide fitness; posts seed expense at order id.
- **Scheduler / Night caller:** `engine/scheduler/work-orders.ts`; per-tick `engine/agronomy.ts#createAgronomySystem` advances the stand; the stand persists in field state across the Day-365 clock roll (`advanceCropStandTick` handles `day === 365 → yearIndex + 1` at `phenology.ts:640`).
- **Persisted state / invariants:** `field.cropStand` (population, stage, GDD, vernalization), seed inventory consumption, `workOrders`; `engine/state/invariants.ts` bounds stands/orders.
- **Observation / alert:** plant result discloses `plantingWindow`, `requiredHorizonDays: 730`, `horizonDays: 730`, `harvestYearOffset: 1`, `requiresMultiYear: true` (`tools/registry-work-order-planting.ts:1759-1763`); seed-shortage alerts (`engine/input-market.ts#inputMarketObservation`) with enabling tool `order_input`.
- **Ledger / NAV settlement:** seed expense via real inventory or `provisionalCropSeedCostCents`; WW-03 (High) affects the inventory path; growing-crop value (`engine/crop-valuation.ts#growingCropValueCents`) carries into NAV.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

- **WW-01 (Critical):** the span is **not** representable in the scored horizon. Planting at day ~250 (Sep) with `year_offset: 1` puts harvest at absolute days 551–566; the only disclosed enabling tool is the CLI flag `season --days 730`, outside the public tool surface. The engine refuses harvest with `OUTSIDE_HARVEST_WINDOW` + `requiredHorizonDays: 730`. Source-derived impossibility — no runtime probe required.
- **WW-03 (High):** seed pricing at the 1¢/seed floor applies at the plant gate when real inventory is used; documented in stage 12 and `findings-and-fixes.md`.

## Resolved since prior audit

- The "whole-field harvest window end omits year offset" defect is resolved in current source (`cropCalendarWindow(..., yearOffset)` + `endOrdinal = window.endDay` ⇒ [551,566]); see `findings-and-fixes.md#Resolved since prior audit`. It does not change WW-01.
