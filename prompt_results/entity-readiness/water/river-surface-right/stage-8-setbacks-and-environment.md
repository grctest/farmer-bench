# Stage 8 — Setbacks and environmental gates

Verdict: **Fully functional** for settlement consumption; setback distance derivation resolved (WF-02). **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot/flood-risk farmstead, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `fieldWaterSetbackCheck`: well <30m & >15mm; water <10m & >20mm; house <15m & >25mm; efficacy 0.7 | `water-rights.ts#fieldWaterSetbackCheck:1456-1492` | source-verified | pass |
| distances from parcel features (WF-02) | `water-rights.ts#fieldSetbackDistancesFromFeatures:1503-1516` | source-verified | pass |
| consumed at settlement (not advisory) | `water-rights.ts:1876-1889` | source-verified | pass |
| consumed at order time + third-breach escalation | `field-work-irrigation-gates.ts:79-121` | source-verified | pass |
| `fieldWaterBudgetView` advisory reader with live caller | `water-rights.ts:2173-2256`; `tools/registry/observability.ts:635` | source-verified | pass |
| `community.ts#waterSetbackGate` publishes neighbour and distance | `community.ts#waterSetbackGate:916-952`; `tools/registry/community.ts:1961` | source-verified | pass |

## Complete trace

- **Exposed.** `set_field_setbacks` (order 105.2, water, M/A/E, `water.ts:592-711`) records bounded distances (or derives them from parcel features via `fieldSetbackDistancesFromFeatures`); `manage_water_ops action:block/unblock`; `irrigate_field`/`schedule_irrigation` carry the order-time setback gate.
- **Reachable.** No certification gate; `set_field_setbacks` validates numeric distances and water-class/buffer arguments, returning `VALIDATION_ERROR` on mistypes (`:618-659`). Distances are persisted on the field.
- **Executed.** Order gate `assertIrrigationOrderGates` reads `field.distanceToWaterM/WellM/HouseM`, calls `fieldWaterSetbackCheck` with the requested mm, warns on breach, records `community_complaint` on the third complete breach (`:79-121`). Settlement `applyIrrigateCompletion` calls the same helper with the **applied** mm and multiplies delivery by `setback.efficacyFactor = 0.7` on breach (`water-rights.ts:1876-1889`).
- **Effective.** A breach reduces delivered soil water (and therefore yield benefit) while the pumped volume is still charged to the right and electricity — a real economic consequence, not a notice. `waterSetbackGate` surfaces the binding neighbour (`neighbour-creek` or first water-body neighbour) and distance in the community status read (`community.ts:928-951`); its `enablingTool` is currently `spray_field`, which is drift-oriented rather than water-specific (documentation drift, peripheral — rolled into RS-06's helper-drift family rather than a separate finding).
- **Observable and recoverable.** Breach warnings appear in order data (`setbackBreach`, `setbackUnknown`, `warnings`), and a repeat breach raises a community complaint through the neighbour path; `get_field_status` publishes `fieldWaterBudget` from the advisory `fieldWaterBudgetView`.
- **Settled and durable.** Distances are persisted field state; `boundedFieldSetback` caps them at 1,000 m and `assertFieldState` validates optional fields. Complaints/violations persist and feed scoring/NAV standing.
- **Repeatable and economical.** Deterministic per field/distance/mm; idempotent notice ids and once-per-year escalation.

## Exact source symbols

`engine/water-rights.ts#fieldWaterSetbackCheck/#boundedFieldSetback/#fieldSetbackDistancesFromFeatures/#withFieldSetbacks/#fieldWaterBudgetView` · `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` · `engine/community.ts#waterSetbackGate` · `tools/registry/water.ts#set_field_setbacks`.

## Gaps

No stage-specific open finding; WF-02 is resolved.
