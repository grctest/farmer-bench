# Stage 7 — Profit, invariants and repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Cross-domain invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Valid after seam mutation. |
| Forage budget binds to herd | `src/farmbench/engine/forage.ts#forageBudgetClosure` (1523-1592), `#winterStoredForageDemand` (1500-1508) | source-verified | Demand uses ration hay/silage per head-day. |
| Budget alert | `src/farmbench/engine/forage.ts#forageAlerts` (1639-1648) | source-verified | Fires on `emergencyFeedKg > 0`. |
| Combined NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Both enterprises. |

## F19-02 re-check

The prior note said the forage head-day budget alerts do not bind to actual herd
consumption. In current source `forageBudgetClosure` computes demand from
`winterStoredForageDemand` (ration `hayKgPerHeadDay` / `silageKgPerHeadDay` × head),
and `forageAlerts` fires from that closure's `emergencyFeedKg`. The alert therefore
does bind to herd ration state; **F19-02 does not reproduce** in source.

A coexistence count is not proof that the cross-domain flow changed production or
cash, and no 365-day run was executed.

## Verdict

**Not verifiable** for economic outcome; invariants and the seam wiring are source-supported. No runtime run; no persona-profitability claim.
