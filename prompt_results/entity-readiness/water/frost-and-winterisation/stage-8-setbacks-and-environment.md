# Stage 8 — Setbacks and environmental gates

## Scope

`fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house
<15 m & >25 mm; efficacy 0.7 on breach) consumed at settlement;
`fieldWaterBudgetView` treated as a read-only advisory reader exposed on
`get_field_status` rather than a gate.

## Trace — setback check

- **Definition:** `fieldWaterSetbackCheck` (`water-rights.ts:1456`). Thresholds
  and warning strings exactly match: well <30 m & >15 mm
  (`setback_breach:irrigation_inside_wellhead_exclusion`), water <10 m & >20 mm
  (`runoff_routing:irrigation_water_to_ditch`), house <15 m & >25 mm
  (`setback_breach:irrigation_near_houses`). `efficacyFactor` = 0.7 on any
  breach, else 1. Non-negative finite `mm` enforced.
- **Order-time consumption:** `assertIrrigationOrderGates`
  (`tools/registry/field-work-irrigation-gates.ts`) runs the check, adds
  `setbackBreach`, `warnings`, and escalates a 4th repeat breach to a
  `community_complaint` violation via `recordViolation`.
- **Settlement consumption:** `applyIrrigateCompletion` runs the same check and
  multiplies `deliveryFactor * setback.efficacyFactor` (0.7), so a breach reduces
  effective soil water and therefore the yield channel (stage 6). This is a real
  gate, not a notice.
- **Distance authority:** `fieldSetbackDistancesFromFeatures` +
  `withFieldSetbacks` (`water-rights.ts:1503`/`1518`) derive distances from
  parcel features; the public `set_field_setbacks` tool records them from the
  parcel catalog and echoes any caller-supplied distance in `ignoredArgs`.

## Trace — `fieldWaterBudgetView`

- `fieldWaterBudgetView` (`water-rights.ts:2173`): pure read over
  `state.water.rights/wells/irrigationEvents`; computes `rightsMl`, `usedMl`,
  `remainingMl`, well capacity, drought-adjusted capacity, `windowAdvice`,
  `winterisation`, `waterPriorityAdvisory`.
- **Exposure:** called by `tools/registry/observability.ts:670` for
  `get_field_status` as `fieldWaterBudget`.
- **Not a gate:** no action consumes this view to allow/refuse; its doc explicitly
  says it never writes state. That matches the doc's advisory-reader contract —
  it is not a "documented reader that never gates an action", it is a status
  readout, so this is a pass. (The prompt's note about a reader that never gates
  an action does not apply to this view.)
- It does share the FW05-01 read-side staleness at a year boundary because it
  reads persisted `usedMl` directly.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| `fieldWaterSetbackCheck` at ordering | `assertIrrigationOrderGates` | pass |
| `fieldWaterSetbackCheck` at settlement | `deliveryFactor *= efficacyFactor` in `applyIrrigateCompletion` | pass |
| Efficacy 0.7 / breach thresholds | `water-rights.ts:1456` | pass |
| Escalation | 4th repeat breach → `community_complaint` violation | pass |
| `fieldWaterBudgetView` read-only | no writer; exposed via `get_field_status` | pass (year-boundary staleness → FW05-01) |
| Documented reader gate | not applicable (it is a status view) | pass |

## Status

Evidence class: `source-verified`. Outcome: functional.

