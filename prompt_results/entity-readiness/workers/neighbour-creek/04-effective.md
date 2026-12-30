# Stage 4 — Spatial and setback interaction (Effective gate)

## Scope

Manure and spray setbacks to water must use this neighbour's `distance_km`, `bearing`,
`sensitive_crop` or `water_body` flags where the documented seam requires them.

## What is effective (source-verified)

| Seam | Symbol | Uses neighbour-creek facts? |
|---|---|---|
| Drift geometry target | `sprayDriftGeometryForField` (`crop-interventions.ts:303-341`) | yes — `nearestSensitiveNeighbour` gives 0.4 km + `bearing: 'south'`, `targetDistanceM = distanceKm * 1000`, `bearingDeg` from `NEIGHBOUR_BEARING_DEG` |
| Drift exposure filter | `neighbourIsDriftExposed` (`community.ts:895-913`) | yes — `kind === 'water_body' || waterBody` within 1.5 km |
| Drift complaint roll | `applySprayDriftComplaints` (`crop-interventions.ts:412-532`) | yes — per-neighbour `distanceKm`, `bearing`, risk; persists `NOTICE-SPRAY-DRIFT-…` and complaint record |
| Continuous drift risk | `driftComplaintRisk` (`community.ts:1007-1041`) | yes — `water_body`/`waterBody` sensitivity 1.0, proximity `1/(1+d²)`, bearing alignment |
| Pre-spray hold decision | `sprayDriftDecision` (`community.ts:1043-1060`, tolerance 0.25) | yes — refuses `spray_field` with `enablingTool: 'get_drift_risk'` (`registry/field-work.ts:370-395`) |
| Spray label buffer | `work-order-label-checks.ts:409` + `work-order-planning.ts:520-528` | uses `nearestSensitiveNeighbour(...).distanceKm * 1000` as `distanceToSensitiveM`, then `bufferMet` (`application-constraints.ts:350-366`) |
| Water setback read-out | `waterSetbackGate` (`community.ts:919-953`) | looks up `neighbour-creek` (or first water body) and compares `field.distanceToWaterM ?? neighbour.distanceKm * 1000` against `WATER_SETBACK_MIN_DISTANCE_M = 30` |

## What is NOT effective

### NC-H1 — the 30 m water setback is advisory-only

`waterSetbackGate` has exactly two references: its definition (`community.ts:919`) and the
`get_drift_risk` read-out (`registry/community.ts:2007`). No spray path
(`registry/field-work.ts`, `work-order-label-checks.ts`, `crop-operations.ts`) and no manure path
(`registry/manure.ts`, `manure-application.ts`) calls it or checks `WATER_SETBACK_MIN_DISTANCE_M`.
Consequences:

- `spray_field` on a field whose persisted `distanceToWaterM` is below 30 m is not refused or
  recorded by the water-body gate. The label buffer gate only compares `bufferMet`
  (`application-constraints.ts`) against the 0.4 km nearest-sensitive distance, which always passes
  (400 m ≫ label buffer).
- `apply_manure` uses `manureSetbackCheck` (`manure-application.ts:731-782`) against
  `field.distanceToWaterM` with `MANURE_SETBACK_M.waterM`, and records a `manure_runoff`
  **regulator violation** (`registry/manure.ts:584-590`) — it never calls `waterSetbackGate`,
  never targets `neighbour-creek`, and never moves the water body's standing. Repeat runoff
  escalation (`registry/manure.ts:632-644`, `registry/field-work-irrigation-gates.ts:110-124`)
  records `recordViolation({kind:'community_complaint'})` — a compliance record, not a neighbour
  complaint against `neighbour-creek`.
- `fieldWaterSetbackCheck` (`water-rights.ts:1456-1490`) for irrigation uses a 10 m threshold on
  `field.distanceToWaterM` and likewise escalates only to compliance records.

### NC-M1 — a field-level distance shadows the water-body catalog distance

`waterSetbackGate` (`community.ts:943-944`) prefers `field.distanceToWaterM` over
`neighbour.distanceKm * 1000`. That field value is produced by the public `set_field_setbacks` tool
(`registry/water.ts:603-700`) from `fieldSetbackDistancesFromFeatures`
(`water-rights.ts:1503-1515`), which returns **8 m** (parcel has `flood_risk`) or **60 m** — a
parcel-feature constant, not the 0.4 km of `neighbour-creek`. So after an agent calls
`set_field_setbacks` (which the `apply_manure` warning `setback_unknown:state_distances_required`
nudges it to do), the gate's `distanceM` is 60 (or 8), not 400:

- A normal field reports `waterSetback.distanceM = 60`, not 400.
- A `flood_risk` parcel reports `8` and therefore `violation: true` with
  `WATER_SETBACK_VIOLATION` although the nearest water body is 0.4 km away — a false positive from a
  fabricated distance.
- `set_field_setbacks` silently ignores caller-supplied `distanceToWaterM` numbers (returns them in
  `ignoredOverrides`), so the only way to align the field with the water body is to omit it.

Default opening: `buildStartingState()` writes `openingSetbacks = {}` when
`options.setbackDistances` is absent (`scenario.ts:691-698`), so the field initially has no
`distanceToWaterM` and the gate correctly falls back to 400 m.

## Gate result

**Effective — partial (fail).** Drift geometry, complaint risk and label buffer consume the water
body's `distance_km`, `bearing` and `water_body` flag correctly; the dedicated 30 m water-setback
gate is advisory-only (`NC-H1`) and is shadowed by a parcel-catalog distance once set (`NC-M1`).
