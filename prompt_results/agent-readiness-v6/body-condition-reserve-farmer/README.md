# Body-condition and reserve farmer — agentic readiness audit

Narrow strategy: a **condition watcher** whose edge is early warning (score body
condition, trend it, keep feed and water reserves above the mortality line through
freezes and shortages). This audit asks whether that condition tech tree works
end-to-end through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional -> Partially functional** (verdict unchanged).

- **Technical support: Partially functional.** Condition scoring, reserves,
  shortage allocation, Night mortality and forage budgeting are implemented and
  run. One observability link is still source-verified dead: the worst
  hunger/thirst tier is computed by helpers with no caller (BC-02). Two further
  observability gaps were added in the enhancement pass: reserve-cover alerts use
  fixed per-head needs rather than species needs (NEW-01), and the published
  condition score carries no basis tag (NEW-02).
- **Economic result: Not verifiable.** No fixed-seed 365-day run was re-probed.

Enhancement pass: the former BC-03 ("body condition never reaches cull value")
was **invalidated** on current source - the live sale and cull paths do pass
`herd.conditionScore` through `defaultCullPriceCentsPerHead` to
`cullValueCents`. BC-02 was re-confirmed. Counts: **1 confirmed / 0 corrected /
1 invalidated / 2 new**. Runtime not re-probed (seed 42, current ruleset,
standard diversified farm, 365 days).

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
| 7 | [stage-7-profit.md](stage-7-profit.md) | Condition -> value live; economic not established |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**,
**runtime-probed** or **historical**. Nothing here is runtime-probed.
