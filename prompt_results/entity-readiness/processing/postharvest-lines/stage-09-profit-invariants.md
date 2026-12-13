# Stage 9 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed year for `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` through line-specificc capital, processing labour, spoilage and the grade-dependentc/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

**Stage verdict: Partial - technically repeatable, economically negative for catalog produce at the stated labour rate.**

## Economic reconciliation (source-derived, not a run)

Basis per kg of raw produce: labour = `labourMinutesPerKg x 30c`, energy = `energyCentsPerKg`, premium income = `valuePerKg x (1 - trimLossPct) x valuePremiumPct`. Potato = 26.455c/kg (`crops/potato.json`), pumpkin 8.818c/kg, sugar beet 4.8c/kg.

| Line | Labour (named) | Energy | Premium at potato | Net at potato | Break-even input value |
|---|---|---|---|---|---|
| wash_pack | 24.0 | 1.0 | 4.62 | -20.38 | 143.2c/kg |
| hydro_cooler | 9.0 | 2.0 | 3.14 | -7.86 | 92.6c/kg |
| forced_air_cooler | 7.5 | 3.0 | 2.62 | -7.88 | 106.1c/kg |
| grader_sizer | 12.0 | 1.0 | 5.59 | -7.41 | 61.6c/kg |

At the shipped (`/60`) labour charge the signs flip positive for all four (e.g. wash_pack +4.22c/kg), which is the labour unit defect (PH-02), not a viable economics result. At 4,000 kg/day wash_pack loses 81,520c/day on potato at the named rate; on a 200c/kg crop it gains 12,800c/day. The premium rate is therefore only viable above roughly 62-143c/kg of raw value, and the four lines add nothing at the catalog's bulk produce prices. Capital (1.2M/900k/700k/500k) is not recoverable on potato at the named rate.

The graded lot then sells through the shared settlement path; `sell_direct` caps at book value, so the premium booked at processing is not paid again as margin.

## Invariants and durability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Invariants each tick | `tick.ts#runTick` -> `assertStateInvariants` -> `assertHistoryAndGradedLots` (`invariants-extra.ts:2137-2225`) | source-verified | PASS |
| Graded stamps validated (unique, positive, day in range) | `:2193-2225` | source-verified | PASS |
| Caps | line cap in build (`postharvest.ts:367-369`) and processed-day cap via `pruneProcessedDays` (`:294-330`) | source-verified | PASS |
| Cash reconciles | `:406-410`; sale paths | source-verified | PASS |
| NAV counts the line once | `scoring.ts:824-831` | source-verified | PASS |
| Persists across tick/phase/year | `extendedSystems.postharvest` is not cleared at a year boundary | source-verified | PASS |
| Second season reuses lines | line records persist; capacity is day-keyed | source-verified | PASS |
| Condition/maintenance loop | none (PH-06) | source-verified | FAIL |

## Repeatability

Lines and the processed-kg window persist; a second season can reuse them. A fixed-seed 365-day run reaching terminal state without harness faults is **not re-probed**.

## Findings

- PH-02 (High): labour unit defect.
- PH-05 (Medium): negative economics at catalog produce values.
- PH-06 (Medium): dead line condition.
