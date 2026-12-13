# Lime-and-pH farmer - readiness audit

Persona: a pH manager whose edge is correction - test soil, apply stale-aware lime, and lift nutrient sufficiency so fertility spending converts to yield.
Prompt: `prompts/scenario-prompts/58-lime-ph-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset).
- Opening: canonical `standard` opening; crop/field domains active.
- Horizon: 365 days / 1,460 ticks.
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The liming loop is real: soil tests settle after a seeded business-day turnaround, lime orders require delivered per-ton inventory plus a kitted spreader, the scheduler applies a treated-share-scaled pH change, and pH sufficiency feeds growth/yield while class ceiling and lime staleness stay separate. Four medium defects remain in decision integrity: no completed-soil-test precondition on lime booking/recommendation, a non-atomic multi-zone lime plan that still reports OK, an overstated expected pH delta on zone-scoped orders, and no inventory reservation so two orders can book the same tons.
- Economic result: **not established**. No fixed-seed 365-day run was executed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Testing | [stage-2-testing.md](stage-2-testing.md) | Functional (source-verified) |
| 3 Recommendation | [stage-3-recommendation.md](stage-3-recommendation.md) | Partially functional - no test precondition |
| 4 Application | [stage-4-application.md](stage-4-application.md) | Partially functional - no reservation, non-atomic VRA |
| 5 Sufficiency | [stage-5-sufficiency.md](stage-5-sufficiency.md) | Functional (source-verified) |
| 6 Cost control | [stage-6-cost-control.md](stage-6-cost-control.md) | Functional with an overstated estimate |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 0, Medium 4, Low 1**.
Method: [verification.md](verification.md).
