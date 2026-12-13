# Stage 4 - Scoring effect

Verdict: **Partially functional**. The arena adjustment is live and gated, but it is a constant, not an orchard-specific price.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` | source-verified | `src/farmbench/engine/competitor-arena.ts:26` |
| The adjustment applies only with a live arena | source-verified | `src/farmbench/engine/scoring.ts:1279-1295`, `:1297-1315`, `:1346-1368` |
| Occupancy is 1, so the adjustment is -20 bps of NAV | source-verified arithmetic | `scoring.ts:1285-1294`; slots 5,000/5,000 |
| The adjustment is independent of which NPCs exist while the sum >= 100% | source-verified | `competitor-arena.ts:121-124` |
| An absent arena stays bit-identical | source-verified | `scoring.ts:1283-1284` |
| orchard's capacity enters only its own NAV growth | source-verified | `competitor-arena.ts:286-291` |
| No NPC custom-work income reaches the farm | source-verified | `src/farmbench/engine/custom-job-market.ts` never reads `state.competitors` |

## Complete trace

- **Public tool/action and schema**: none - part of `scoreFarmRun`.
- **Registration/availability**: scoring engine.
- **Handler -> engine mutation**: `withNpcCapacityAdjustment`.
- **Scheduler/Night caller**: scoring at snapshot/terminal NAV.
- **Persisted state and invariants**: reads `state.competitors.elevatorSlots`.
- **Observation/alert**: NAV breakdown.
- **Ledger/NAV settlement**: score-side valuation only.

## Findings

- **NO-04 (Medium)**: no downside path (orchard's minimum return is 3 + 4 + 7 - 2 = 12 bps/day). Fix: add a downside/mean-reversion term and bound compounding. Positive regression: an NPC can lose NAV. Negative regression: no adjustment without an arena.
- **NO-05 (Medium)**: two arena models. The persisted engine arena drives NAV rows; the runner arena (`src/farmbench/runner/competitors.ts`) drives `clearSharedMarket`, `shareArenaCapacity` and `relativeNavRanking`, and its `advanceCompetitorArena` is used only by `src/farmbench/validity/competitors.ts`. Fix: one authority fed by `state.competitors`. Positive regression: ranking derives from persisted NAV. Negative regression: no hidden NAV exposed.
