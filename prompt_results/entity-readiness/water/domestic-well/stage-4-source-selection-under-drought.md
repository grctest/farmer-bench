# Stage 4 — Source selection under drought

## Scope

Verify `selectWaterSource` filters on annual volume after the drought cut and positive availability, sorts by cost, reliability then id, and that the well cut (`1 − 0.25·severity`), reclaimed cut (`1 − 0.1·severity`) and surface cutoff (`0.35 + (1 − reliability)·0.5`) are deterministic for a seeded drought and visible through `get_water_status`.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Selector | `src/farmbench/catalog/water.ts#selectWaterSource({catalog, requiredMl, droughtSeverity?, requiredDailyLpm?})` | source-verified |
| Filter | `waterSourceDroughtAvailability(source, severity) > 0` **and** `source.annual_limit_ml * availability >= requiredMl` **and** (when supplied) `waterSourceDailyCapacityLpm(source, severity) >= requiredDailyLpm` | source-verified |
| Sort | `waterSourceCostCents(left, requiredMl) − right` → `reliability_pct` desc → `compareCodeUnits(left.id, right.id)`; deterministic, no RNG | source-verified |
| Input validation | negative/non-finite `requiredMl`, `requiredDailyLpm` throw `RangeError`; severity clamped 0..1 | source-verified |
| Well cut | `source_type === 'well'` → `1 − droughtSeverity * 0.25` (domestic_well: 1.0 → 0.75) | source-verified |
| Reclaimed cut | `source_type === 'reclaimed'` → `1 − droughtSeverity * 0.1` (catalog helper) | source-verified |
| Surface cutoff | `cutoff = 0.35 + (1 − reliability_pct/100)*0.5`; `droughtSeverity >= cutoff ? 0 : 1 − severity/cutoff`. `river_surface_right` at 75% → cutoff 0.475 | source-verified |
| Seeded drought severity | `src/farmbench/engine/water-rights.ts#droughtSeverityForState` reads the active `drought` event and `eventSeverityMagnitude` from the seeded event system; absent event → 0 | source-verified |
| Caller wiring | `src/farmbench/tools/registry/water.ts#get_water_status` calls `selectWaterSource` with `requiredMl` derived from crop soil deficit × stage weight (or the sum of held right limits), `requiredDailyLpm` from the same demand, and the live drought severity; `recommendedSourceId` + per-source `recommended` published | source-verified |
| Observation of states | `sources[]` publishes `droughtSeverity`, `availabilityFactor`, `reliableFlowLpm`, `capacityLpm`, `costCentsPerMl`, `reliabilityPct`, `recommended`; `recommendationBlocked {reason, enablingTool:'buy_water_right'}` when none qualifies | source-verified |
| Other readers | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` builds the same `sourceViews` and picks the cheapest available; `#waterService` embeds `droughtSeverity` and `curtailment.advisoryRisk` from `waterPriorityAdvisory` | source-verified |
| Determinism check | no `uniform`/`rng` call inside the selector; the only seeded input is the drought event severity | source-verified |

Worked numbers (source-derived): at severity 0, `domestic_well` availability 1.0, cost 22¢/ML (catalog) / 33.23¢/ML (settled); `river_surface_right` 0.9 (comfortable) and 9.9¢/ML → cheaper if within annual volume. At severity 0.5, surface 0 (≥ cutoff 0.475) while the well is 0.875 (21.875 ML). At severity 1, the well is 0.75 (18.75 ML) and surface 0. So a required volume above 18.75 ML leaves **no** eligible catalog source → `recommendationBlocked`.

## Gate verdicts

- **Exposed** — pass. Selection is a pure catalog helper reached from two live readers.
- **Reachable** — pass. `get_water_status` is phase `*`.
- **Executed** — pass (read path; no mutation).
- **Effective** — pass for the domestic well and surface curves; a depleted surface right drops out while the well keeps pumping at 75%.
- **Observable** — pass. Every per-source cut is published, plus the blocked reason and the enabling tool.

## Findings

- **DW-06 (Low)** — the engine-side `droughtAvailabilityForSource` used by `wellCapacityMm`/`fieldWaterBudgetView` resolves the curve by **source type** (first catalog row) and falls back to the well curve when no catalog row exists. A `reclaimed` right therefore gets the 25% well cut in engine settlement even though the catalog helper defines a 10% cut. Latent while the catalog has no reclaimed source, but it will bite the moment one is added.
