# Stage 4 - Source selection under drought (domestic well)

**Verdict: Partially functional** [source-verified]. The selection predicate, ordering, well/reclaimed/surface availability curves and `get_water_status` disclosure are implemented and deterministic. Two gaps remain: the drought cut reads only declared drought *events* while the agronomy ET/rain path also treats a drought *climate regime* as drought (DW-10), and the reclaimed curve has no catalog row (DW-12). Selection is advisory: `buy_water_right` never calls it.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. No runtime probe: for seed `3` I cannot re-derive whether a drought event fires without running the engine, so I reason about the function, not one realized season.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_water_status` publishes `droughtSeverity`, `recommendedSourceId` and one row per source with `availabilityFactor`, `reliableFlowLpm`, `capacityLpm`, `costCentsPerMl`, `settledCostCentsPerMl`, `pumpEfficiency`, `recommended`; `fieldDecisionProjection` publishes the same source views. |
| Reachable | pass | Read-only paths in every phase (`get_water_status`) or field status. |
| Executed | pass | `selectWaterSource` runs in the real handler, not a helper only. |
| Effective | partial | It only recommends. `buy_water_right` takes an explicit `sourceId` and never consults the recommendation; the drought cut that matters for settlement is applied separately in `wellCapacityMm`. |
| Observable | pass | `availabilityFactor` (0.75 for the well at severity 1), `capacityLpm` (104 at severity 1) and `recommended` are visible, and the rejection `SOURCE_UNAVAILABLE_DROUGHT` names the drought when a source is unpurchasable. |
| Settled | n/a | No ledger or NAV effect from selection. |
| Repeatable | pass | Pure deterministic function of the catalog, severity and required volume. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `get_water_status` (`water.get_status`, order 103, `*`); source views also ride `get_field_status`/`get_observation` through `fieldDecisionProjection`. |
| Registration/availability predicate | Admitted in all phases; no state predicate. |
| Handler | `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`. |
| Engine mutation | None. Reads `droughtSeverityForState`, `eventSeverityMagnitude`, `selectWaterSource`, `waterSourceDroughtAvailability`, `waterSourceDailyCapacityLpm`, `waterSourceCostCents`, `waterSourceReliableFlowLpm`. |
| Scheduler/Night caller | The `events` tick system writes `EventState` start/expiry; the `climate` system writes the regime. No water code writes either. |
| Persisted state/invariants | `state.events` (eventId, severity, startTick, expiresAtTick, compoundFactor), `state.climate.regime`. |
| Observation | `data.sources[]`, `data.recommendedSourceId`, `data.recommendationBlocked` (`no_catalog_source_available_under_drought` at severity 1, otherwise `no_catalog_source_meets_required_volume`), and `waterService.droughtSeverity`. |
| Ledger/NAV settlement | None. |
| Exact source symbols | `src/farmbench/catalog/water.ts#selectWaterSource`, `#waterSourceDroughtAvailability`, `#waterSourceDailyCapacityLpm`, `#waterSourceReliableFlowLpm`, `#waterSourceCostCents`; `src/farmbench/engine/water-rights.ts#droughtSeverityForState`, `#droughtAvailabilityForSource`, `#catalogWaterSourceForType`; `src/farmbench/engine/events.ts#isEventActive`, `#eventSeverityMagnitude`, `#droughtActiveForState`, `#EVENT_SEVERITY_MAGNITUDE`; `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`. |
| Evidence class | source-verified. |

## The three cuts, exactly as coded (source-verified)

`waterSourceDroughtAvailability(source, s)` with `s` clamped by callers and validated to `[0,1]`:

- well: `1 - 0.25 s` (domestic well: 1.0 -> 0.75).
- reclaimed: `1 - 0.10 s` (no catalog row exists; unreachable from `selectWaterSource`).
- surface: `cutoff = 0.35 + (1 - reliability) x 0.5`; `s >= cutoff` -> 0, else `1 - s/cutoff`. For `river_surface_right` (75% reliability) `cutoff = 0.475`.

`droughtSeverityForState` returns 0 unless a `drought` event is active at `state.clock.ticks`; otherwise `clamp(eventSeverityMagnitude(event), 0, 1)`, where the shipped bands are low 0.4, medium 0.7, high 1.0, amplified by `max(1, compoundFactor)` and capped at 1. The shipped `drought` event has severity `high`, so a plain drought event means a 25% well cut; a compounded event cannot exceed it.

Determinism: severity is a pure function of persisted event state, and event state is generated from the seed by the `events` system. A fixed seed therefore fixes the cut, but I did not run seed `3`, so the realized drought for that seed is **not re-probed**.

`selectWaterSource` predicate as coded (stricter than "limit >= required"): `availability > 0` AND `annual_limit_ml x availability >= requiredMl` AND (when `requiredDailyLpm` is supplied) `waterSourceDailyCapacityLpm >= requiredDailyLpm`; ordering is ideal energy cost for `requiredMl`, then reliability descending, then code-unit id.

## Findings

- **DW-10 (Medium)** - drought event cut vs drought regime. See [findings-and-fixes.md](findings-and-fixes.md#dw-10).
- **DW-12 (Low)** - unreachable reclaimed curve and lost reliability in `WaterSourceLike`. See [findings-and-fixes.md](findings-and-fixes.md#dw-12).
- **DW-13 (Low)** - per-field capacity readout uses the well curve for every source type. See [findings-and-fixes.md](findings-and-fixes.md#dw-13).
