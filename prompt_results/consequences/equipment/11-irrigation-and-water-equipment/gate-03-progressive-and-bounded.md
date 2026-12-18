# Gate 3 - Progressive and bounded

Water deficit/excess, drought, freeze/burst, wear and debt must worsen under
explicit clamps and integer settlement. All rows are **source-verified** unless
marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field`, `manage_water_ops`, `repair_burst_pipe`, `set_variable_irrigation`, `recalibrate_sensor`, `repair_infrastructure_asset` |
| Registration/availability predicate | Phase-gated only; irrigation binds a capable pivot |
| Handler | `src/farmbench/tools/registry/water.ts`, `water-operations.ts`, `field-work.ts`, `crop-animal-expansion.ts` |
| Engine mutation | `water-rights.ts`, `water-operations.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `machinery-system.ts`, `infrastructure-assets.ts` |
| Scheduler/Night caller | `agronomy.ts` Night burst; `labor-system.ts#runNightDomainPasses`; `machinery-system.ts` wear; `automation.ts` infrastructure Night |
| Persisted state | Field water/moisture, burst stamp, winter stamp, uniformity, frost guard, trough records, sensor drift, asset failure/condition, runoff stamps, structure condition |
| Observation/alert | Capacity-clamp and over-application notices; winterisation overdue; pump-dependent notice; sensor drift notice |
| Recovery action | Repair, winterise, service, recalibrate, drain |
| Buyer/disposal gate | Asset and lot values read the same condition/grade |
| Ledger/NAV settlement | Every progression either posts a bounded cost or writes a bounded condition/water value |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#wellCapacityMm` |
| Evidence class | source-verified |

**Verdict: PASS (bounded), with one High proportionality defect in zone-scoped
settlement.**

## Published clamps

- Irrigation depth per order: `(0, 100]` mm (`createIrrigateWorkOrder`).
- Well deliverable depth: `wellCapacityMm` = `capacityLpm × 1440 × condition ×
  sourceAvailability / (acres × 4,046.8564224)`, floored at 0; wells keep a 25%
  drought cut, reclaimed 10%, surface rights fall toward a reliability cutoff
  [source-verified `water-rights.ts#wellCapacityMm`,
  `catalog/water.ts#waterSourceDroughtAvailability`].
- Annual volume: `remainingMlForRight` honours `allocationMl`, `curtailmentPct`
  and `usedMl`; a pass is clamped to `min(requested, remainingRightMm,
  remainingCapacityMm)` and discloses `IRRIGATION_CAPACITY_CLAMPED`
  [source-verified].
- Soil: `SOIL_SATURATED` at field capacity; `BELOW_WILTING_POINT` for a
  standless field; retention capped at `fieldCapacityMm` with
  `IRRIGATION_OVERAPPLICATION` when excess is wasted [source-verified].
- Uniformity: `pivotUniformityFactor` floors delivered depth at 0.5 and marks
  `clogged` below 70; `walkPivotInspection` reports the missed share.
- Drought severity: clamped 0..1 by `eventSeverityMagnitude`; absent event is 0
  (`droughtSeverityForState`).
- Burst: one per field-year (notice id keyed by field and year); out of service
  `BURST_REPAIR_WINDOW_DAYS` = 21 absolute days; repair cost 65,000c posted once
  by ledger once key.
- Frost arms: `MAX_FROST_ARMS_PER_NIGHT` 4, `MAX_FROST_ARM_RECORDS` 24,
  `FROST_PROTECTION_COST_CENTS` 18,000, survival at most 0.85
  (`frostProtectionOutcome`).
- Trough checks capped at 24; irrigation events capped at 400 in
  `applyIrrigateCompletion` and 24 in `recordWateringRound`; heated troughs
  capped at 16.
- VRI: at most 6 zones, factor 0.5-1.5, unknown/duplicate zones refused
  (`setVariableIrrigation`).
- Sensor drift: `SENSOR_DRIFT_ACCRUAL_PER_DAY` 0.02, clamped to 1;
  recalibration retains 25% of drift and recovers half of the remaining
  accuracy (`sensorRecalibrationEffect`), cost 3,500c.
- Water-system structure wear: 0.5 condition points every 30th day
  (`structuresWearNight`); storm damage capped at 40% per event
  (`MAX_STORM_STRUCTURE_DAMAGE_PCT`); failure threshold 20 for fixed structures
  (`STRUCTURE_FAILED_CONDITION_PCT`).
- Infrastructure failure risk capped at 0.9 (Night) / 0.95 (inspection), with
  the asset losing 15 condition on failure; pump/well service derate is 0.
- Pivot machine wear: `applyMachineWear` caps one tick at 5 points; breakdown
  probability capped at 0.6 (`machineBreakdownProbability`); fuel tank reserve
  is 5 L (`FUEL_TANK_RESERVE_L`).

## Proportionality defect

**Zone-scoped irrigation is not bounded by the irrigated acres.**
`water-rights.ts#applyIrrigateCompletion` settles `settleVariableIrrigation(field,
appliedMm)` for every zone of the field (`variable-irrigation.ts` maps
`irrigationZoneIds(field)`), then writes each zone's `soilWaterMm` and sets the
whole-field `soil.waterMm` from the acreage-weighted mean, even when the order's
`acres` (from `acresForZoneCreate`) cover only a subset of zones. A 10-acre pass
on a 40-acre field therefore raises 40 acres of soil water by the same depth.
The physical bound is only field capacity, not the pumped acres. See
`findings-and-fixes.md` FB-11-01.
