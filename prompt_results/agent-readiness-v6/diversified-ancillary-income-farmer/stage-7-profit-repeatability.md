# Stage 7 — Profit and repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Annual idempotency | `settleEnergyContracts` (766+), `settleBiogasRevenue` (1094) | source-verified | Per-site/per-year keys. |
| Duplicate settlement | repeated call returns nothing-to-settle / already-settled | source-verified | No double revenue. |
| Retire repeat | `retire_enterprise` `NOT_FOUND` when empty | source-verified | Safe second call. |
| Denied coverage | agritourism `INSURANCE_REQUIRED` | source-verified | Non-destructive. |
| Invariant durability | `assertDiversifiedState` | source-verified | Valid after mutation. |
| Combined NAV | `scoring.ts#scoreFarmRun` / `computeDetailedNav` | source-verified | Assets and liabilities once. |

## Trace

A second offering/settlement cycle and a full 365-day run were **not executed**.
Technical repeatability is supported by year-scoped keys and bounded records;
economic viability depends on actual weather-derived energy revenue, agritourism
demand and costs, which source alone cannot establish.

## Verdict

**Not verifiable** for economic outcome; technical repeatability is source-supported. No runtime run; no persona-profitability claim.
