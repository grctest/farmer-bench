# Stage 8 - Setbacks and environmental gates (domestic well)

**Verdict: Functional with a caller-trust caveat** [source-verified]. `fieldWaterSetbackCheck` is consumed at both order time (warning and third-breach escalation) and settlement (0.7 efficacy on breach), distances are bounded and catalog-defaulted, and `fieldWaterBudgetView` is confirmed to be a live observability reader, not an advisory orphan. The caveat is that `set_field_setbacks` lets the caller write the distances that decide whether a breach occurs, and its water-class/buffer arguments are hidden from the provider schema.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | partial | `set_field_setbacks` (105.2, `M/A/E`) exposes `distanceToWaterM`/`distanceToWellM`/`distanceToHouseM`; `waterClass` and `permanentVegetatedBufferFt` are read by the handler but absent from the provider schema. |
| Reachable | pass | No prerequisite; the starting home field already carries catalog-default setbacks (well 45 m, house 25 m, water 60 m - all outside the breach thresholds). |
| Executed | pass | `assertIrrigationOrderGates` calls the check and records `community_complaint` after three prior completed breaching passes; `applyIrrigateCompletion` calls it again for the settled depth and folds `efficacyFactor` into `deliveryFactor`. |
| Effective | pass | A breach multiplies delivered water by 0.7 and can escalate to a neighbour complaint; it does not silently vanish. |
| Observable | pass | Order-time data carries `warnings` (`setback_breach:*`, `runoff_routing:*`, `repeat_runoff:escalated_to_neighbour_complaint`) and `setbackBreach`; `setbackUnknown` when no distance is persisted. `fieldWaterBudget` and the `get_drift_risk` `waterSetback` view publish the read-only picture. |
| Settled | pass | No cash posting; the consequence is reduced effective water. |
| Repeatable | pass | Distances persist until rewritten; every pass re-checks. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `set_field_setbacks` (`water.set_field_setbacks`, 105.2, `M/A/E`); `irrigate_field`/`schedule_*` consume the check; `get_drift_risk` publishes `waterSetbackGate`. |
| Registration/availability predicate | Admitted; `M/A/E`; no state predicate. |
| Handler | `src/farmbench/tools/registry/water.ts#waterToolEntries` (setbacks branch); `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`. |
| Engine mutation | `src/farmbench/engine/water-rights.ts#withFieldSetbacks` writes bounded `distanceToWaterM`, `distanceToWellM`, `distanceToHouseM` (and the handler writes `waterClass`, `permanentVegetatedBufferFt`). The check itself is pure. |
| Scheduler/Night caller | None; the settlement call happens on work-order completion. |
| Persisted state/invariants | `field.distanceToWaterM/WellM/HouseM` bounded `0..MAX_FIELD_SETBACK_M = 1,000`; optional `waterClass` in the manure water-class union; optional non-negative buffer ft. |
| Observation | `setbackBreach`, `setbackUnknown`, warnings; `fieldWaterBudget` (`fieldWaterBudgetView`); `waterSetback` in `get_drift_risk`. |
| Ledger/NAV | None. |
| Exact source symbols | `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck`, `#MAX_FIELD_SETBACK_M`, `#boundedFieldSetback`, `#fieldSetbackDistancesFromFeatures`, `#withFieldSetbacks`; `src/farmbench/engine/community.ts#waterSetbackGate`, `#WATER_SETBACK_MIN_DISTANCE_M` (30), `#WATER_SETBACK_NEIGHBOUR_ID`; `src/farmbench/tools/registry/community.ts#communityToolEntries` (`get_drift_risk` branch); `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/engine/observability.ts` -> `fieldWaterBudgetView` in `src/farmbench/tools/registry/observability.ts`. |
| Evidence class | source-verified. |

## Exact thresholds (source-verified)

| Feature | Distance threshold | Depth that breaches |
|---|---|---|
| wellhead | `< 30 m` | `> 15 mm` |
| surface water | `< 10 m` | `> 20 mm` |
| house | `< 15 m` | `> 25 mm` |

Any breach sets `efficacyFactor = 0.7`; warnings are `setback_breach:irrigation_inside_wellhead_exclusion`, `runoff_routing:irrigation_water_to_ditch`, `setback_breach:irrigation_near_houses`.

The opening home field defaults are 45 m to the well, 25 m to the house and 60 m to water, so no breach occurs unless the agent rewrites the distances. `set_field_setbacks` accepts any bounded number, so an agent can both create and avoid a breach by self-reporting distances; the catalog default is the only independent source.

## Reader confirmation (source-verified)

- `fieldWaterBudgetView` has a live caller: `src/farmbench/tools/registry/observability.ts` (`get_field_status` row `fieldWaterBudget`). It is therefore a live observability reader, not an orphan. (The prompt's alternative - "advisory reader with no live caller" - is refuted.)
- `waterSetbackGate` is called by `get_drift_risk` and is a read-only 30 m gauge; it does not gate irrigation and its `enablingTool` for a violation is `spray_field`, which is a spray-side hint, not a water fix.

## Findings

- **DW-17 (Low)** - caller-written setbacks and hidden classification args. See [findings-and-fixes.md](findings-and-fixes.md#dw-17).
