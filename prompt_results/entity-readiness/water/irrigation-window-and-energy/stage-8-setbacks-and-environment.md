# Stage 8 — Setbacks and environmental gates

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

The setback check is consumed at settlement with the published distances and efficacy; the budget view is correctly a read-only advisory reader, not a gate.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `fieldWaterSetbackCheck`: well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 | `water-rights.ts#fieldWaterSetbackCheck` (1456–1492) | source-verified | Pass |
| Distances bounded to 0..1,000 m | `#boundedFieldSetback`/`MAX_FIELD_SETBACK_M` (1494–1501) | source-verified | Pass |
| Consumed at settlement (not just advice) | `applyIrrigateCompletion:1876–1889` → `setback.efficacyFactor` in `deliveryFactor` | source-verified | Pass |
| Order-time setback gate and third-breach escalation | `field-work-irrigation-gates.ts:79–126` → `recordViolation(community_complaint)` when `priorSetbackBreaches >= 3` | source-verified | Pass |
| `fieldSetbackDistancesFromFeatures` feeds `waterSetbackGate` (WF-02 resolved) | `water-rights.ts:1503–1516`, `community.ts#waterSetbackGate:916`, `tools/registry/community.ts:1961` | source-verified | Pass |
| Settable bounded distances via `set_field_setbacks` | `tools/registry/water.ts:595–709`, `withFieldSetbacks` (1518–1532) | source-verified | Pass |
| `fieldWaterBudgetView` is read-only advisory on `get_field_status` | `water-rights.ts#fieldWaterBudgetView` (2173–2257); `tools/registry/observability.ts:635` | source-verified | Pass |

## Complete trace

- **Exposed:** `set_field_setbacks` (M/A/E, 105.2) and `manage_water_ops` community actions; `fieldWaterBudgetView` is a field row on `get_field_status`, never a mutation tool. `waterSetbackGate` is surfaced through the community tool surface.
- **Reachable:** `set_field_setbacks` derives unspecified distances from parcel features (`flood_risk`, `home_yard`) and validates caller-supplied numbers are finite and bounded; invalid water class / buffer values return `VALIDATION_ERROR` before writing.
- **Executed:** both the order-time gate (`assertIrrigationOrderGates:79–126`) and settlement (`applyIrrigateCompletion:1876–1889`) call `fieldWaterSetbackCheck` with persisted field distances and the same mm. A breach multiplies `deliveryFactor` by 0.7, lowering soil water and therefore yield; a third breach in a season records a neighbour complaint.
- **Effective:** the 0.7 efficacy is an economic/yield consequence at settlement, not a notice-only flag. The community `waterSetbackGate` uses the same feature-derived distances for neighbour-standing consequences.
- **Observable and recoverable:** setback warnings (`setback_breach:*`, `runoff_routing:*`) and `setbackBreach`/`setbackUnknown` flags are returned with the work order; `set_field_setbacks` lets the agent record measured distances. Unknown distances are disclosed rather than silently treated as clear.
- **Settled and durable:** no direct cash posting from the setback check; the consequence flows through the settled field water and the compliance violation record, both persisted and invariant-checked.
- **Repeatable and economical:** the check is pure; repeated irrigation of a breaching field compounds the violation count (third breach escalates), so guard paths fail safely with an actionable remedy.

Finding raised at this stage: none. The prompt's "a documented reader that never gates an action is a finding" caution does not apply: `fieldWaterBudgetView` is documented and implemented as an advisory reader (IEW-03 corrected), while the actual gate `fieldWaterSetbackCheck` is live at settlement.
