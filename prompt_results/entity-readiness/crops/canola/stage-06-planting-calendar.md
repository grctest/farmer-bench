# Stage 6 — Planting calendar: right / too early / too late

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `plant_field` / zoned planting (`field-work.ts`, order 11),
  `get_planting_thermal_advice`/`get_replant_advice` readouts,
  `get_crop_guide`, `manage_insurance` (prevented planting). Planting schema
  admits `replant`, `varietyId`, target population, depth/downforce; aliases
  normalised; unknown variety refused.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Window Mar 15–Apr 15, optimum Apr 1–15 | `canola.json#planting.window`/`#optimal_window`; `work-order-planning.ts#plantingWindowsForCrop` publishes catalog window; `timing-curves.ts#PLANTING_SLOPES.canola.optimalDay = 98` (Apr 8, inside optimum) | source-verified |
| Final planting day 140 | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.canola = 140` and `FINAL_PLANTING_DAYS`; `calibrated-finance.ts#canola.finalPlantingDay = 140` for insurance | source-verified |
| Early-spring optimum slopes and soil gate | `timing-curves.ts#PLANTING_SLOPES.canola` (0.003 early / 0.006 late per day, min soil temp 5 °C); `#plantingDateYieldFactor`, `#soilTemperatureGate` live in `crop-zones.ts` and `crop-completion.ts` | source-verified |
| Calibrated variants live | `timing-curves.ts#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` consumed by `crop-zones.ts` / `crop-completion.ts` | source-verified |
| Late planting voids coverage / 0.7 factor | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR = 0.7`; `crop-completion.ts` applies late insurance factor (lines 862–867) | source-verified |
| Too-early crusting/stand kill/replant cost | `timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`, `#crustingStandFactor` (advisory alias); `observe-alerts.ts#canolaCrustAlertDeadlineRunDay` clamps to the final-planting deadline; `registry-work-order-planting.ts` REPLANT_REQUIRED path (lines 855–884) | source-verified |
| Replant rebinds seed/labour/machine, new stand | `registry-work-order-planting.ts#createPlantingWorkOrder` with `replant:true` → plant work order → scheduler bind; `crop-completion.ts#applyPlantCompletion` produces a new stand | source-verified |
| Insurance prevented-planting uses day 140 | `calibrated-finance.ts#canola.finalPlantingDay = 140`; `insurance-engine.ts` consumes published final planting date; `finance/insurance-night.ts#insuranceSettlementNight` refuses indemnity on unplanted acre | source-verified |
| Early window reachable under opening phase locks | `tools.md#Dispatcher sessions`: phase M/A/E plant tools, capacity-gated; no hidden prerequisite — canola plantable from opening standard state | source-verified |

## Complete trace

- **Registration/availability:** plant order phase M/A/E, binds resources before
  seed consumption; work-order planning publishes deadlines and frost warnings.
- **Handler → engine mutation:** `createPlantingWorkOrder` → scheduler →
  `crop-completion.ts#applyPlantCompletion` writes stand with planting fitness
  from date/soil/herbicide/unharvested history and 0.65 stand.
- **Scheduler/Night:** seed consumed once at bind; carry-over/resume enforce
  resume conditions (`scheduler/carry-over.ts#resumeConditionsMet`).
- **Persisted state/invariants:** stand, field history, planting stamps; id
  high-water marks prevent replayed ids.
- **Observation/alert:** `plantingWindowDeadlines`, canola crust alert with
  deadline day + enabling tool, frost override, thermal advice.
- **Ledger/NAV:** seed expense at bind; replant cost quoted from seed cost and
  remaining-season GDD; growing crop valued in NAV.
- **Repeatability:** deterministic slope/void math; guard paths (frozen ground,
  untrafficable, post-deadline void) fail safely.

No open finding unique to this stage.
