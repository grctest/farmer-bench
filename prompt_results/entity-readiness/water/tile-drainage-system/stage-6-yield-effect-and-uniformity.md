# Stage 6 — Yield effect and uniformity — tile drainage system

**Verdict: Fully functional** for the tile-relevant uniformity/water-stress wiring. `pivotUniformityFactor` matches the published formula, `inspect_pivot` → `walkPivotInspection`, `set_variable_irrigation` → `setVariableIrrigation`/`variableIrrigationFactor`, `schedule_irrigation` → `sensorIrrigationAdvice`, and settlement applies the uniformity factor to retained soil water so a clogged pivot visibly costs yield. `yield.ts#waterStressFactor` remains advisory with no production caller; live water stress is `soil.ts#waterStress` → `etWaterQualityFactor` and the ET-deficit path. Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** `inspect_pivot` (`field-work.ts#fieldWorkToolEntries`, order 15.16, phase `'*'`, optional `uniformityPct`/`uniformity_pct`); `set_variable_irrigation` (`crop-animal-expansion.ts`, order 146, `M/A/E`, `rates[]` with `zoneId`/`factor`); `schedule_irrigation` (order 146.5, `M/A/E`, `fieldId`).
- **Registration & availability predicate:** each registered once; no placeholder/shadow.
- **Handler:** `inspect_pivot` validates 0..100 and calls `walkPivotInspection`; `set_variable_irrigation` calls `setVariableIrrigation` (bounds 0.5–1.5, ≤6 zones, duplicate-zone rejection); `schedule_irrigation` calls `sensorIrrigationAdvice(field, state.sensors, clock, seed)` (bounded noisy reading, hidden truth never published) then `createIrrigateWorkOrder` + `assertIrrigationOrderGates`.
- **Engine mutation:** `setVariableIrrigation` persists zone multipliers; `variableIrrigationFactor` scales effective water at settlement; `water-rights.ts#applyIrrigateCompletion:1865-1903` applies `uniformityFactor` from `pivotUniformityFactor` (≥85 → 1; else `max(0.5, 0.55 + pct/200)`), `stageWeight`, setback efficacy and VRI to `effectiveMm`, then writes `field.soil.waterMm`. A clogged pass emits `PIVOT_UNIFORMITY` with the missed share.
- **Scheduler/Night caller:** irrigation work orders settle via `crop-completion.ts#applyIrrigateCompletion` dispatch; drainage/yield quality via agronomy tick.
- **Persisted state & invariants:** `field.pivotUniformityPct`, `field.zoneIrrigation` (VRI), `field.soil.waterMm`, `field.cropStand` cumulative quality; `sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY` / `accrueSensorDrift`, `advanceSensorDriftNight`.
- **Observation/alert:** `get_drainage_status`, `observability.ts#get_field_status` (uniformity factor), `PIVOT_UNIFORMITY` notice, `waterOpsAlerts`.
- **Ledger/NAV settlement:** irrigation energy posted once (stage 11); uniformity changes water delivered per cent, not caller-set economics.
- **Exact source symbols:** `water-rights.ts#pivotUniformityFactor#walkPivotInspection`, `variable-irrigation.ts#setVariableIrrigation#variableIrrigationFactor`, `sensor-irrigation.ts#sensorIrrigationAdvice`, `yield.ts#waterStressFactor` (advisory), `soil.ts#waterStress`, `agronomy.ts#etWaterQualityFactor`, `tools/registry/crop-animal-expansion.ts#schedule_irrigation#set_variable_irrigation`, `tools/registry/field-work.ts#inspect_pivot`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | Three single registrations, complete schemas | source-verified |
| Reachable | Pass | `M/A/E`; sensor advice creates a real work order; hidden moisture not required | source-verified |
| Executed | Pass | Handlers call the named helpers; settlement applies factors | source-verified |
| Effective | Pass | Lower uniformity → lower `effectiveMm` → lower retained soil water → lower yield quality; `waterStress` reaches `etWaterQualityFactor` (`agronomy.ts:1946-1953`) | source-verified |
| Observable and recoverable | Pass | `inspect_pivot` reports under-watered share; `servicePivot` raises uniformity 8 points (`water-operations.ts#servicePivot`) | source-verified |
| Settled and durable | Pass | VRI multipliers and uniformity persist on field; energy cost posted from engine-derived volume | source-verified |
| Repeatable and economical | Pass | Advisory helpers (`yield.ts#waterStressFactor`, `timing-curves.ts#lodgingLossFactor`) confirmed to have no production caller; drift accrues and priced recalibration writes it down | source-verified |

## Findings at this stage

- None. `yield.ts#waterStressFactor` is correctly left advisory (public export and authority-map entry only; no settlement call site found), so it is not double-counted as a live multiplier.

## Resolved since prior audit

- None specific to uniformity; the live/advisory split is current source behavior (source-verified).
