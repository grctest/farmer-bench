# Stage 8 — Setbacks and environmental gates

**Verdict: Partially functional.** Live math and escalation, but opt-in at opening and caller-settable.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Math | well <30 m & >15 mm; water <10 & >20; house <15 & >25; efficacy 0.7 | `engine/water-rights.ts:1363-1399` | source-verified |
| Settlement | `deliveryFactor` | `engine/water-rights.ts:1735-1748` | source-verified |
| Order gate | warnings + escalation | `tools/registry/field-work-irrigation-gates.ts:85-142` | source-verified |
| Producers | feature-derived, bounded | `engine/water-rights.ts:1401-1439` | source-verified |
| Opening | only when supplied | `engine/scenario.ts:694` | source-verified |
| Setter | `set_field_setbacks` | `tools/registry/water.ts:521` | source-verified |
| Budget view | advisory with live caller | `engine/water-rights.ts:2026`; `tools/registry/observability.ts:597` | source-verified |

## Trace

A breach reduces delivered mm by 0.7 and, on the third repeat, records a neighbour complaint; unknown distances deliver fully with a warning.

## Findings

- **WI-06 (Medium):** the gate can be absent or evaded.
- **WI-10 (Low):** stale "no production caller" premise.
