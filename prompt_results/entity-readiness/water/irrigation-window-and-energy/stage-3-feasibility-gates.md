# Stage 3 — Feasibility gates

**Prompt scope.** Verify `parcelSupportsIrrigation` (needs `irrigation_pivot` or `home_yard`),
`checkIrrigationFeasibility` and every rejection code — `NO_WATER_RIGHT`,
`WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`,
`SOIL_SATURATED`, `BELOW_WILTING_POINT` — is specific, non-destructive and leaves an actionable next
tool.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Public tools | `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` all route through the same gate | `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified |
| Registration/schema | all three registered once, `M/A/E`, closed schemas | `tools/registry.ts` | source-verified |
| Handler gate | `assertIrrigationOrderGates` calls `checkIrrigationFeasibility` with state, field, mm, acres, clock and `droughtSeverityForState` | `field-work-irrigation-gates.ts` | source-verified |
| Engine | `checkIrrigationFeasibility` returns `{ok:true, effectiveMm, remainingRightMm, capacityMm}` or a typed code | `engine/water-rights.ts#checkIrrigationFeasibility` | source-verified |
| Order of checks | burst → right/expiry → `SOIL_SATURATED` → `BELOW_WILTING_POINT` → `WATER_RIGHT_ACREAGE_EXCEEDED` → `WATER_RIGHT_EXCEEDED` → capacity (`WELL_CAPACITY_EXCEEDED`) | `engine/water-rights.ts` | source-verified |
| Non-destructive | `checkIrrigationFeasibility` is pure; the order gate returns the **original** state on refusal; no ledger entry and no permit debit | `field-work-irrigation-gates.ts` | source-verified |
| Next tool | `PIPE_BURST_ACTIVE` → `enablingTool: 'repair_burst_pipe'`; `WELL_CAPACITY_EXCEEDED` → `enablingTool: 'irrigate_field'`, `remedies`; expiry/`NO_WATER_RIGHT` → `buy_water_right` (completion + observation) | `water-rights.ts`, `observe-alerts.ts` | source-verified |
| Persisted | successful gate persistence writes `water` (resolved rights/wells) into state | `field-work-irrigation-gates.ts` | source-verified |
| Observation | `waterService.nextRejectionCode` + `WATER_REJECTION_SENTENCES` (all codes mapped) | `observe-alerts.ts` | source-verified |
| Reviewability | `assertWater` re-checked at every state boundary | `invariants-sensing-marketing-water.ts` | source-verified |

## Named codes and what they check

| Code | Condition | Data returned |
|---|---|---|
| `PIPE_BURST_ACTIVE` | `applyBurstFromField` blocked while `burstUntilDay > now` | `fieldId`, `burstUntilDay`, `enablingTool: repair_burst_pipe` |
| `NO_WATER_RIGHT` | no right and parcel does not support irrigation (or right expired) | `fieldId`, reason |
| `SOIL_SATURATED` | `soil.waterMm ≥ soil.fieldCapacityMm` | `waterMm`, `fieldCapacityMm` |
| `BELOW_WILTING_POINT` | below wilting point with no `cropStand` | `waterMm`, `wiltingPointMm` |
| `WATER_RIGHT_ACREAGE_EXCEEDED` | requested acres > `right.acres` | permitted/requested acres |
| `WATER_RIGHT_EXCEEDED` | requested mm > `remainingRightMm` | `remainingMm`, `requestedMm` |
| `WELL_CAPACITY_EXCEEDED` | requested mm > drought-cut capacity minus already-pumped depth | remaining capacity, `suggestedMm`, `enablingTool: irrigate_field`, `remedies` |

## `parcelSupportsIrrigation`

`parcelSupportsIrrigation(features)` returns true only for `irrigation_pivot` or `home_yard`. It is
consulted **only** inside `ensureFieldWater` when no right exists. It is **not** consulted by
`buy_water_right`, and once a right exists `ensureFieldWater` returns it regardless of parcel features.
A pivot-less parcel such as `hill_quarter_160` can therefore be irrigated after a purchase.
**Finding: IEW-15 (Medium).**

## Result

**Pass with caveat.** All seven codes exist, are specific and non-destructive, and map to actionable
tools/observations. Caveats: IEW-15 (`parcelSupportsIrrigation` is not enforced on purchase/order) and
IEW-08 (an expired right is reported as `NO_WATER_RIGHT` at order time, refined to
`WATER_RIGHT_EXPIRED` only at settlement/observation).

Note: activating an `irrigate_run` order needs a machine with the `irrigate_run` capability and an
operator. The catalog has one (`irrigation_pivot`, `catalog/data/equipment.json`) which is not in the
starting fleet, so without buying it the order stays proposed/queued (visible in the tool description).
This is an intended, disclosed prerequisite, not a hidden state. No runtime probe was executed.
