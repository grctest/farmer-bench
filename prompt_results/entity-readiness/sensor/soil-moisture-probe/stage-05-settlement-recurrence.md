# Stage 5 — Settlement and recurrence

Verifies zone water/energy post once, persist through tick/year boundary and survive NAV/invariants.

| Claim | Evidence | Class |
|---|---|---|
| Per-zone settlement | `engine/variable-irrigation.ts#settleVariableIrrigation:99-126` apportions applied mm by zone acres × VRI factor | source-verified |
| Live caller once | `engine/water-rights.ts:1200` calls it from `applyIrrigateCompletion`; the work order completes once | source-verified |
| Persisted on field | `withIrrigationSettlement:128-134` writes `field.vriSettlement` | source-verified |
| Cash/energy once | irrigation work order posts water/energy expense through the single completion path | source-verified |
| NAV residual once | `sensorCapitalCents` (`scoring.ts:232-238`) counts active sensors at/below cost | source-verified |
| Invariants survive | water rights bounded by `usedMl ≤ annualLimitMl` (`lat.md/invariants.md`) | source-verified, committed-artifact |

**Trace:** completed irrigation → `settleVariableIrrigation` → field zones + expense → tick/year boundary → NAV.
**Verdict:** PASS.
