# Stage 2 — Scoring

Verdict: **partially functional**
Evidence: source-verified.

## Question
Is body condition derived and bounded per species/detail level, and does the trend start from real scores and update on Night?

## Trace

| Element | Value |
|---|---|
| Public tools | `track_condition` (`animal-care.ts:902`), `get_herd_status` |
| Handler | `src/farmbench/tools/registry/animal-care.ts` `track_condition` start/stop writes the tracked herd seam; `herdStatus` reads `bcsTrend(herd.conditionScoreHistory ?? [])` |
| Engine | `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` (weight ratio 0.9/0.8/0.7/0.6 → 5..1), `#bcsTrend`, `#nextBcsHistory` (14-entry bound); `src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth` (health-derived fallback) |
| Night mutation | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` appends history for tracked herds through `nextBcsHistory`; `src/farmbench/engine/livestock.ts#updateLivestock` runs in the live daily path |
| Persisted state | `conditionScore`, `conditionScoreHistory` |
| Observation/alert | `reserves:condition:<herd>` alert when the trend is falling (`conditionTrendIsFalling`), enabling `get_herd_status` |
| Ledger/NAV | condition feeds cull value and welfare, not a direct posting |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **partial** (trend visible, but not the per-head tier breakdown); Settled pass; Repeatable pass.

## Gap
`herdStatus` reports the aggregate `reserves` from `reserveQualityReport` and the trend, but the per-head `HerdDetailNutritionStatus` (worst hunger/thirst, affected heads) is never surfaced; see [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md). This is BC-02.
