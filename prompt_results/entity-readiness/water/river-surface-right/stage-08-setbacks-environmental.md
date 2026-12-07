# Stage 8 — Setbacks and environmental gates

**Verdict: Partially functional.** Consumed at settlement and escalates, but opt-in at opening and caller-settable.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Math | water <10 m & >20 mm; well <30 m & >15; house <15 m & >25; efficacy 0.7 | `engine/water-rights.ts:1363-1399` | source-verified |
| Settlement | folded into `deliveryFactor` | `engine/water-rights.ts:1735-1748` | source-verified |
| Order gate | warnings + third-breach escalation | `tools/registry/field-work-irrigation-gates.ts:85-142` | source-verified |
| Distance producers | feature-derived / bounded 0..1000 | `engine/water-rights.ts:1401-1439` | source-verified |
| Opening defaults | only when `setbackDistances` supplied | `engine/scenario.ts:694` | source-verified |
| Caller setter | `set_field_setbacks` | `tools/registry/water.ts:521` | source-verified |
| Community gate | `waterSetbackGate` at `community.ts:1863` | `engine/community.ts:704` | source-verified |
| Budget view | advisory reader with a live observability caller | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |

## Trace

A breach still books the order but delivers at 0.7 efficacy and, on the third repeat, records a `community_complaint`. Unknown distances deliver at efficacy 1 with a warning.

## Findings

- **RS-07 (Medium):** distances are absent by default and writable by the agent.
- **RS-10 (Low):** the prompt's "no production caller" claim for `fieldWaterBudgetView` is stale.
