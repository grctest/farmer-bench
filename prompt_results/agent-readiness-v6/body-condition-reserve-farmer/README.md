# Body-condition and reserve farmer — agentic readiness audit

Narrow strategy: a **condition watcher** whose edge is early warning (score body
condition, trend it, keep feed and water reserves above the mortality line through
freezes and shortages). This audit asks whether that condition tech tree works
end-to-end through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Condition scoring, reserves,
  shortage allocation, Night mortality and forage budgeting are implemented and
  run. Two observability/valuation links are source-verified dead: the worst
  hunger/thirst tier is computed by a helper with no caller, and body condition
  never reaches cull value.
- **Economic result: Not verifiable.** No fixed-seed 365-day run was re-probed.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current ruleset |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Livestock detail | standard (herd) — `realism_v1` cohort/individual where noted |
| Runtime | **not re-probed** |

## Stage index

| Stage | Document | Status |
| --- | --- | --- |
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Source-supported |
| 2 | [stage-2-scoring.md](stage-2-scoring.md) | Implemented |
| 3 | [stage-3-reserves.md](stage-3-reserves.md) | Implemented |
| 4 | [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md) | Partial (tiers not surfaced) |
| 5 | [stage-5-mortality.md](stage-5-mortality.md) | Implemented |
| 6 | [stage-6-recovery.md](stage-6-recovery.md) | Implemented |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Economic not established |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**,
**runtime-probed** or **historical**. Nothing here is runtime-probed.
