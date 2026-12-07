# Stage 4 — Timeliness

Do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Lag reduction only from covering subscriptions | Yes | `src/farmbench/engine/info-subscriptions.ts:190-204` |
| Largest reduction wins | Yes | `:196-202` |
| Lag used for delivery day | Yes | `dueAt = addInfoDays(current, lagDays)` `src/farmbench/engine/market-advice.ts:330-331`
| Lag used for staleness noise | Yes | `stalenessMultiplier = 1 + lagDays * 0.15` `src/farmbench/tools/registry/info-advice.ts:578`
| Visit fee waived when covered | Yes | `info-subscriptions.ts:172-182`, caller `info-advice.ts:445-450`
| Catalog lag reductions are non-zero | market_news 1, agronomy 1; weather 0, advisory 0 | `info-subscriptions.ts:32-85` |

## Trace

- Tool/schema: `advisedLagDays(lagDays, subs, current, sourceId)`, `advisedVisitCostCents(...)`.
- Handler: `get_advice` (`info-advice.ts:445-450,537-542`).
- Scheduler/Night caller: `advanceAdviceNight` delivers at `dueAt` (`market-advice.ts:358-371`).
- Evidence class: source-verified.

Verdict: Functional. Timeliness is real for market_news/agronomy; the weather and advisory feeds buy fidelity, not lag.
