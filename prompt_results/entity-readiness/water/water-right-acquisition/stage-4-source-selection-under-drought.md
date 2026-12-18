# Stage 4 — Source selection under drought

**Verdict: Fully functional** (with two Low advisory caveats) · Evidence class: **source-verified**.

`selectWaterSource` filters on `annual_limit_ml × availability ≥ requiredMl`, positive availability and daily capacity, then sorts by cost, reliability desc and id. The well/reclaimed/surface cuts are deterministic functions of seeded drought severity and are published through `get_water_status`. The prior WATER-C finding (surface cutoff not applied at feasibility/settlement) is resolved in current source.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Filter limit × availability | `catalog/water.ts#selectWaterSource:137-147` | source-verified |
| Sort cost → reliability desc → id | `catalog/water.ts#selectWaterSource:148-154` | source-verified |
| Well cut `1 − 0.25·severity` | `catalog/water.ts#waterSourceDroughtAvailability:74` | source-verified |
| Reclaimed cut `1 − 0.1·severity` | `catalog/water.ts#waterSourceDroughtAvailability:75` | source-verified |
| Surface cutoff `0.35 + (1−reliability)·0.5` | `catalog/water.ts#waterSourceDroughtAvailability:76-78` | source-verified |
| Drought severity from seeded events | `water-rights.ts#droughtSeverityForState:393-402` | source-verified |
| Applied at order time | `field-work-irrigation-gates.ts:73` passes severity to feasibility | source-verified |
| Applied at settlement | `water-rights.ts#applyIrrigateCompletion:1800-1806` via `wellCapacityMm(..., right.sourceType)` | source-verified |
| Visible to agent | `tools/registry/water.ts:161-189` (`sources[].availabilityFactor`, `capacityLpm`, `costCentsPerMl`) | source-verified |

## Complete trace

- **Public tool/action + schema**: `get_water_status` returns `recommendedSourceId`, `requiredMl`, `sources[]` (availability, reliable/capacity flow, cost, tariff) and `recommendationBlocked` with `enablingTool: buy_water_right` when no source qualifies.
- **Registration/availability**: single water-group entry (order 103, phase `'*'`).
- **Handler**: computes crop-demand-weighted `requiredMl`/`requiredDailyLpm` from persisted field stands, calls `selectWaterSource` with current severity, projects every catalog row's drought math.
- **Engine mutation**: advisory only — selection does not mutate state; `buy_water_right` uses the same catalog source and refuses availability ≤ 0.
- **Scheduler/Night caller**: drought severity is derived from active events/clock each tick and re-read by the order gate and settlement.
- **Persisted state/invariants**: none for selection; catalog hash covers the source rows.
- **Observation/alert**: `droughtOutletAdvisory`, `recommendedSourceId`, `recommendationBlocked.reason`.
- **Ledger/NAV settlement**: none directly; the chosen source's tariff is stamped onto the right at purchase.
- **Exact source symbol**: `catalog/water.ts#selectWaterSource`, `#waterSourceDroughtAvailability`, `#waterSourceDailyCapacityLpm`; `water-rights.ts#droughtAvailabilityForSource`, `#wellCapacityMm`.

## Findings

- **WRA-2 (Medium)**: `tools/registry/water.ts:236-240` and `observe-alerts.ts:3810-3818` call `wellCapacityMm(well, field.acres, severity)` **without** the right's `sourceType`, so the advisory capacity/flow for a surface right uses the well 25% cut rather than the surface cutoff. The live order/settlement gates do pass `sourceType`; only the readouts drift.
- **WRA-6 (Low)**: `water.json` has no `reclaimed` row, so the reclaimed 10% cut is unreachable; `water-rights.ts#droughtAvailabilityForSource:156-158` also falls back to a 25% cut for an unknown type instead of 10%.
