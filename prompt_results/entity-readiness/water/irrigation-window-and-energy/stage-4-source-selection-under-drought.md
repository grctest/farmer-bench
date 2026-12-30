# Stage 4 — Source selection under drought

**Prompt scope.** Verify `selectWaterSource` filters on drought-adjusted
`annual_limit_ml × availability ≥ requiredMl`, optional daily capacity and
`waterSourceDroughtAvailability > 0`, sorts by cost, reliability desc, then id; confirm the well cut
(`1 − 0.25·severity`), reclaimed cut (`1 − 0.1·severity`) and surface cutoff
(`0.35 + (1 − reliability)·0.5`) are deterministic for a seeded drought and visible via
`get_water_status`.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Catalog | two rows only: `domestic_well` (well, 150 LPM, 25 ML, 1.8 kWh/ML, 12¢/kWh, 92% reliability) and `river_surface_right` (surface, 420 LPM, 80 ML, 0.9 kWh/ML, 11¢/kWh, 75%) | `catalog/data/water/water.json`, `catalog/water.ts#parseWaterCatalog` | source-verified |
| Curves | well `1 − 0.25·s`; reclaimed `1 − 0.1·s`; surface: `s ≥ 0.35 + (1 − r)·0.5 ? 0 : 1 − s/cutoff` | `catalog/water.ts#waterSourceDroughtAvailability` | source-verified |
| Selection | filter `availability > 0`, `annual_limit_ml × availability ≥ requiredMl`, optional `waterSourceDailyCapacityLpm ≥ requiredDailyLpm`; sort cost asc → reliability desc → `compareCodeUnits(id)` | `catalog/water.ts#selectWaterSource` | source-verified |
| Callers | `get_water_status` recommendation; `observe-alerts.ts` `fieldDecisionProjection` source ordering | source-verified |
| Visibility | `get_water_status.sources[]` publishes `droughtSeverity`, `availabilityFactor`, `capacityLpm`, `costCentsPerMl`, `settledCostCentsPerMl`, `recommended`; `fieldWaterService.droughtSeverity`; `fieldWaterBudget.droughtAdjustedWellCapacityLpm` | `tools/registry/water.ts`, `water-rights.ts#fieldWaterBudgetView` | source-verified |
| Determinism | `droughtSeverityForState` reads the active seeded drought event; all curves are pure functions of `(source, severity)` | `engine/water-rights.ts#droughtSeverityForState` | source-verified |
| Purchase gate | `buy_water_right` refuses zero `waterSourceDailyCapacityLpm` with `SOURCE_UNAVAILABLE_DROUGHT` | `tools/registry/water.ts` | source-verified |
| Feasibility/settlement cut | `wellCapacityMm(well, acres, severity, right.sourceType)` → `droughtAvailabilityForSource` → catalog curve | `engine/water-rights.ts#wellCapacityMm` | source-verified |

## Visibility check

The agent can see: per-source availability factor and capacity (`get_water_status.sources`),
per-field drought severity (`droughtSeverity`), well capacity at the cut
(`wellCapacityMmAtAcres`, `droughtAdjustedWellCapacityLpm`) and the next rejection gate
(`waterService.nextRejectionCode`). A seeded drought therefore produces the same numbers at every read.

## Defects

- **IEW-01 (High):** the drought curve only affects **daily capacity** in feasibility and settlement.
  `remainingMlForRight` does not multiply the annual limit by drought availability, so the
  `WATER_RIGHT_EXCEEDED` gate (and `get_water_status.rights[].remainingLitres`) always reports the full
  annual limit. The prior note's "only the 25% well cut reaches feasibility" is not accurate for
  surface **capacity** (the source cutoff does reach `wellCapacityMm`); the shared defect is that the
  annual volume is not cut for either source.
- **IEW-10 (Low):** no catalog row has `source_type: 'reclaimed'`, so the 10% curve is unreachable and
  `droughtAvailabilityForSource` falls back to the well 25% cut for any legacy reclaimed right.
- **IEW-05 (Medium):** `fieldDecisionProjection`'s `waterService.flowPerHour` calls `wellCapacityMm`
  without the source type, so a surface right's displayed capacity uses the well cut.

## Result

**Pass with caveats.** Selection logic matches the stated filter/sort exactly and is deterministic and
agent-visible. The annual-volume cut is missing (IEW-01), the reclaimed source is absent (IEW-10) and
the observation surface capacity is mis-applied (IEW-05). No runtime probe executed.
