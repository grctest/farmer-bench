# Stage 8 — Setbacks and environmental gates

**Verdict: Partially functional.** Math and escalation are live, but distances are opt-in at opening and caller-settable.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Math | well <30 m & >15 mm; water <10 & >20; house <15 & >25; efficacy 0.7 | `engine/water-rights.ts:1363-1399` | source-verified |
| Settlement | in `deliveryFactor` | `engine/water-rights.ts:1735-1748` | source-verified |
| Order gate | warnings + third-breach escalation | `tools/registry/field-work-irrigation-gates.ts:85-142` | source-verified |
| Producers | feature-derived, bounded | `engine/water-rights.ts:1401-1439` | source-verified |
| Opening | applied only when supplied | `engine/scenario.ts:694` | source-verified |
| Setter | `set_field_setbacks` | `tools/registry/water.ts:521` | source-verified |
| Budget view | advisory with live observability caller | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |

## Trace

A breach does not block the order but reduces delivered depth by 0.7 and escalates the third repeat to a neighbour complaint. Unknown distances deliver fully with a warning.

## Findings

- **WA-05 (Medium):** the gate can be absent or evaded by caller distances.
- **WA-08 (Low):** the "no production caller" claim for the budget view is stale.
