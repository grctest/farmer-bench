# Stage 4 — Shortage tiers

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do sequential allocation, hunger/thirst tiers, cohort/individual attribution, condition drift and production loss follow real shortfalls?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare` (`ok` iff share ≥ 1, `hungry` ≥ 0.5, else `starving`), `#thirstTierForShare` (`thirsty`/`parched`), `#rollupCohortsHungerThirst`, `#herdDetailNutritionStatus`, `#nutritionShareAlerts` |
| Night mutation | `src/farmbench/engine/livestock-reserves.ts#conditionDrift` (+0.02/day base, minus up to 0.35 water, 0.25 feed, 0.2 disease) and `#dailyMortality` (0.0002 base plus cause rates) applied through `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Production | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` scales product output once by the lower of feed/water sufficiency |
| Persisted state | per-head shares are derived per tick; no persisted tier breakdown |
| Observation/alert | `nutrition:feed-share:<herd>` / `nutrition:water-share:<herd>` produced by `nutritionShareAlerts`, but **no caller** outside the module (no observation projection, no tool) |
| Ledger/NAV | mortality write-off only |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **fail** for tier attribution; Settled pass; Repeatable pass.

## Gap (BC-02)
A repository-wide search finds `herdDetailNutritionStatus` and `nutritionShareAlerts` referenced only inside `livestock-reserves.ts`. `get_herd_status` publishes `reserveQualityReport` (aggregate days/quality) instead, so an agent cannot see the worst tier or how many heads are affected before mortality. Fix in [findings-and-fixes.md](findings-and-fixes.md).
