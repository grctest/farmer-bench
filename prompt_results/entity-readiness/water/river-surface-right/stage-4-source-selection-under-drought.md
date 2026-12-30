# Stage 4 — Source selection under drought

## Result

**Functional.** `selectWaterSource` is deterministic, catalog-backed and displays its result through
`get_water_status`; the surface cutoff is also applied to an already-held right. One high severity
observation defect is reported in Stage 10 (RS-03).

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Filter — volume | `catalog/water.ts#selectWaterSource` | partial (doc drift) | filters `source.annual_limit_ml * availability >= requiredMl`, not `annual_limit_ml >= requiredMl` as the prompt phrases it (RS-11) |
| Filter — availability | same | pass | `waterSourceDroughtAvailability(source, severity) > 0` |
| Filter — daily LP | same | pass | optional `requiredDailyLpm` compared against `waterSourceDailyCapacityLpm` |
| Sort | same | pass | `waterSourceCostCents(left, requiredMl) − right` → `reliability_pct` desc → `compareCodeUnits(id)` |
| Well cut | `catalog/water.ts#waterSourceDroughtAvailability` | pass | `1 − 0.25·severity` |
| Reclaimed cut | same | pass | `1 − 0.1·severity` |
| Surface cutoff | same | pass | `0.35 + (1 − 0.75)·0.5 = 0.475`; `>= cutoff → 0`, else `1 − severity/cutoff` |
| Determinism | `selectWaterSource` | pass | pure function of catalog + requiredMl + severity; no RNG |
| Visibility | `get_water_status#sources[]` | pass | `droughtSeverity`, `availabilityFactor`, `capacityLpm`, `reliableFlowLpm`, `recommended`, `requiredMl`, `requiredDailyLpm` |
| Held-right cut at gate | `checkIrrigationFeasibility` → `wellCapacityMm(..., right.sourceType)` | pass | RS-01 is **resolved**: the surface availability is multiplied into capacity at both order and settlement |
| Held-right cut at settlement | `applyIrrigateCompletion` → `wellCapacityMm(..., right.sourceType)` | pass | same; a clamp is disclosed by `IRRIGATION_CAPACITY_CLAMPED` |
| Engine curve lookup | `droughtAvailabilityForSource` | partial | resolves the first catalog row of the same `sourceType` from the bundled JSON, not the purchased source id (RS-09) |

## Trace under a seeded drought

1. `droughtSeverityForState(state)` returns 0 unless a `drought` event is active. Shipped
   `drought`/`severe_drought` events use severity `high → magnitude 1.0` (EventSeverityMagnitude),
   so during a shipped drought the surface availability is **0**.
2. `selectWaterSource({ catalog, requiredMl, droughtSeverity: 1, requiredDailyLpm })`:
   - `river_surface_right`: availability 0 → filtered out.
   - `domestic_well`: availability 0.75, `annual_limit_ml × 0.75 = 18.75 ML` → kept when
     `requiredMl ≤ 18.75`.
   So the recommendation switches from the river (no drought) to the well (drought), as designed.
3. A held surface right: `wellCapacityMm(well, acres, 1, 'surface')` →
   `capacity = 315 × 1440 × 1.0 × 0` = 0 → `WELL_CAPACITY_EXCEEDED`.
4. At settlement the same clamp yields `appliedMm = 0` and an `IRRIGATION_CAPACITY_CLAMPED` notice;
   no permit volume and no cash post.

## Findings referenced

- RS-01 — resolved (do not re-report).
- RS-11 (Low) — filter shape doc drift.
- RS-09 (Low) — curve resolved by source type.
- RS-03 (High, Stage 10) — observation reports the well curve for a surface right.
