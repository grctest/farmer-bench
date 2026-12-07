# Stage 8 — Setbacks and environmental gates

**Verdict: Partially functional.** The setback math is consumed at settlement and escalation works, but distances are not seeded at opening by default and are caller-settable.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Setback math | well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 on breach | `engine/water-rights.ts:1363-1399` | source-verified |
| Consumed at settlement | `deliveryFactor = … × setback.efficacyFactor` | `engine/water-rights.ts:1735-1748` | source-verified |
| Consumed at order time | warnings + repeat-breach escalation to neighbour complaint | `tools/registry/field-work-irrigation-gates.ts:85-142` | source-verified |
| Distance producers | `fieldSetbackDistancesFromFeatures`, `withFieldSetbacks`, `boundedFieldSetback` (0..1000 m) | `engine/water-rights.ts:1401-1439` | source-verified |
| Opening defaults | only applied when `options.setbackDistances !== undefined` | `engine/scenario.ts:694-701`, `:452` | source-verified |
| Caller setter | `set_field_setbacks` writes caller distances (defaults to parcel catalog when omitted) | `tools/registry/water.ts:521-636` | source-verified |
| Community gate | `waterSetbackGate` publishes binding neighbour/distance | `engine/community.ts:704`; called at `tools/registry/community.ts:1863` (the prompt's `:1775` is a stale line) | source-verified |
| Budget view | `fieldWaterBudgetView` is a live read-only reader | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |

## Trace

On a breach the order still books, but the delivered depth is multiplied by 0.7 and the third repeat breach records a `community_complaint` violation. Unknown distances produce a `setback_unknown` warning and full efficacy. The budget view never writes state.

## Findings

- **DW-05 (Medium):** default opening carries no distances, and the agent can set them itself; the environmental gate is therefore opt-in/forgeable.
- **DW-08 (Low):** the prompt says `fieldWaterBudgetView` has no production caller; in current source it is called from the observability registry.
