# Stage 7 — Profit

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher run was authorized; profitability is **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Cost surfaces (rights, pumping, service, frost, winterisation, repairs) and yield benefit exist | source-verified | stages 2-6 |
| Reachable | Rights and infrastructure purchasable within annual limits | source-verified (design) | `lat.md/land-water.md` |
| Executed | Energy/repair/service post to ledger; yield factor effects settlement | source-verified | `water-rights.ts:1786-1791`; `yield.ts#etDeficitYieldFactor` |
| Effective | Avoided stress loss is the revenue edge; waterlogging/drainage also affect yield | source-verified (mechanic) | `soil.ts#waterStress`; `lat.md/land-water.md#Irrigation hazards and frost` |
| Observable/recoverable | Budget view, obligations, notices | source-verified | `water-rights.ts#fieldWaterBudgetView` |
| Settled/durable | NAV includes rights/wells; terminal invariants | source-verified | `src/farmbench/engine/scoring.ts#computeDetailedNav`; `invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` |
| Repeatable/economical | Not established; F27-01 distorts cost per delivered mm | not re-probed | — |

## Trace

- **Tool/schema / registration:** as stages 2-6.
- **Handler / engine mutation:** irrigation settles water, usage and cost.
- **Scheduler/Night caller:** water ops and frost at Night.
- **Persisted state/invariants:** rights, events, zone water.
- **Observation/alert:** clamp and hazard notices.
- **Ledger/NAV:** energy cost vs yield benefit.
- **Source symbol:** `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `src/farmbench/engine/scoring.ts#computeDetailedNav`.

## Verdict

Technical support for an irrigated season: **present**. Economic viability: **not established**, and a run's water cost per delivered mm is currently unreliable while F27-01 is open.
