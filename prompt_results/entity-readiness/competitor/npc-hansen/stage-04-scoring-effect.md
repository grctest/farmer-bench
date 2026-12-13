# Stage 4 - Scoring effect

Verdict: **Partially functional**. The arena adjustment is live and gated, but it is a constant driven by saturated occupancy, not by this NPC.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` | source-verified | `src/farmbench/engine/competitor-arena.ts:26` |
| The adjustment is applied to a farm NAV breakdown only when `state.competitors` exists | source-verified | `src/farmbench/engine/scoring.ts:1279-1295` (`npcCapacityNavAdjustmentCents`), `:1297-1315` (`withNpcCapacityAdjustment`), `:1346-1368` (opening and terminal) |
| Occupancy is `min(1, sum(min(capacity, booked)) / sum(capacity))` | source-verified | `scoring.ts:1285-1294` |
| With the current catalog occupancy is exactly 1, so the adjustment is -20 bps of NAV | source-verified arithmetic | 7 slots x 5,000 booked / 7 slots x 5,000 capacity = 1 |
| The same -20 bps applies regardless of which NPC (or how many) are present, as long as total declared share >= 100% | source-verified | `competitor-arena.ts:121-124`; the adjustment reads only aggregate slots |
| An absent arena stays bit-identical | source-verified | `scoring.ts:1283-1284` returns 0 without `state.competitors` |
| hansen's own capacity enters its own NAV growth through `customWorkBps` | source-verified | `competitor-arena.ts:286-291` |
| No custom-work income reaches the farm from the NPC | source-verified | `custom-job-market.ts` never reads `state.competitors`; the farm's `contractorCapacityPct` is its own field (`src/farmbench/engine/shop.ts:710-718`) |

## Complete trace

- **Public tool/action and schema**: none - the adjustment is part of `scoreFarmRun` (scoring), surfaced in the NAV breakdown.
- **Registration/availability**: scoring engine.
- **Handler -> engine mutation**: `withNpcCapacityAdjustment` rewrites the breakdown total and bucket.
- **Scheduler/Night caller**: scoring runs at snapshot/terminal NAV.
- **Persisted state and invariants**: reads `state.competitors.elevatorSlots`.
- **Observation/alert**: NAV breakdown (`navBreakdown`).
- **Ledger/NAV settlement**: no ledger post; the adjustment is a score-side valuation.

## Findings

- **NH-04 (Medium)**: the NPC return is always positive (conservative 2 + custom 7 + capacity 12 - 2 jitter = 19 bps minimum for hansen), so relative NAV pressure grows monotonically and no farm performance can change the NPC side. Fix: give the NPC path a downside term tied to its behaviour and market conditions, and cap or mean-revert the compounding. Positive regression: an NPC NAV can fall in a bad week. Negative regression: the adjustment still applies only with a live arena.
- **NH-05 (Medium)**: two arena models coexist. The engine arena (`src/farmbench/engine/competitor-arena.ts`) drives persisted NAV; the runner arena (`src/farmbench/runner/competitors.ts`) drives `clearSharedMarket`, `shareArenaCapacity` and `relativeNavRanking` in `get_competitors`, and its `advanceCompetitorArena` is used only by `src/farmbench/validity/competitors.ts`. The two apply different return formulas (engine adds capacity/custom work; runner adds price strength), so the NAV shown in the rows and the ranking are not the same model. Fix: one arena authority; have `get_competitors` derive rows and ranking from the persisted arena. Positive regression: rank rows are computed from `state.competitors` NAV. Negative regression: no hidden NAV is exposed.
