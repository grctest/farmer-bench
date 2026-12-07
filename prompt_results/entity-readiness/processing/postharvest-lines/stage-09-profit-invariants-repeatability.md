# Stage 9 - Profit, invariants and repeatability

Invariants bound lines and day keys; NAV includes structures and inventory. Economics are unprobed.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Invariants | postharvest caps/day keys | `src/farmbench/engine/state/invariants-extra.ts:133-156` | Pass |
| NAV | structures + inventory | `src/farmbench/engine/scoring.ts:565-590` | Pass |
| Repeat season | persisted lines | `postharvest.ts:136-142` | Not probed |

## Source-derived economics (not runtime-probed)

- `wash_pack`: 1.2M c capital, 18% premium, 0.8 min/kg labour at 30 c/min = 0.4 c/kg labour + 1 c/kg energy.
- `grader_sizer`: 0.5M c capital, 22% premium, 0.4 min/kg = 0.2 c/kg labour + 1 c/kg energy.
- The premium is credited as `other_income` at processing time, not at sale (see PH-C), so book equity rises before a buyer pays.

## Findings

- **PH-C (Medium):** the grade premium is recognised as income and capitalised into inventory at processing (`postharvest.ts:557-560,618-630`), so NAV rises before sale and may not be realised if the lot later spoils or sells below book.

## Verdict

Technical: durable. Economic: Not verifiable.
