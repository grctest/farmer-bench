# Stage 8 — Setbacks and environmental gates

**Stage verdict: Fully functional (source-verified).**

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Thresholds | `fieldWaterSetbackCheck`: well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; breach ⇒ `efficacyFactor: 0.7` | `water-rights.ts:1456-1492` |
| Order gate | `assertIrrigationOrderGates` (shared by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`) calls `fieldWaterSetbackCheck`, records a `community_complaint` violation on a 4th+ breach and returns `setbackBreach`/warnings | `field-work-irrigation-gates.ts:79-139` |
| Settlement consumption | `applyIrrigateCompletion` recomputes `fieldWaterSetbackCheck(...).efficacyFactor` and applies it to `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor` | `water-rights.ts:1868-1912` |
| Distances | `fieldSetbackDistancesFromFeatures` maps `flood_risk`→8 m water, `home_yard`→45 m well / 25 m house; `withFieldSetbacks` persists bounded distances at right purchase | `water-rights.ts:1503-1531`, `tools/registry/water.ts:620-686` |
| Budget view | `fieldWaterBudgetView` is pure/read-only and is attached to `get_field_status` (`fieldWaterBudget`), never gating an action | `water-rights.ts:2173-2260`, `observability.ts:675` |
| Runoff | `fieldWaterSetbackCheck` breach emits `runoff_routing:irrigation_water_to_ditch` | `water-rights.ts:1474-1481` |

## Assessment

`fieldWaterSetbackCheck` is consumed at settlement (not merely order time) and
`fieldWaterBudgetView` is correctly a read-only advisory reader exposed on
`get_field_status`. This matches the intent statement in section 8.
