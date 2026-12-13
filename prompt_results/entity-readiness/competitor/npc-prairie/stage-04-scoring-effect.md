# Stage 4 - Scoring effect

Verdict: **Partially functional**. The arena adjustment is live and gated but constant.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` | source-verified | `src/farmbench/engine/competitor-arena.ts:26` |
| The adjustment applies only with a live arena | source-verified | `src/farmbench/engine/scoring.ts:1279-1295`, `:1297-1315`, `:1346-1368` |
| Occupancy 1 -> -20 bps of NAV | source-verified arithmetic | `scoring.ts:1285-1294` |
| Independent of which NPCs exist while the sum >= 100% | source-verified | `competitor-arena.ts:121-124` |
| Absent arena is bit-identical | source-verified | `scoring.ts:1283-1284` |
| prairie's capacity enters its own NAV growth | source-verified | `competitor-arena.ts:286-291` |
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

- **NP-04 (Medium)**: no downside path; prairie's minimum return is 5 + 11 + 16 - 2 = 30 bps/day, compounding to roughly 3x per year with no loss state. Fix: downside/mean-reversion term and bounded compounding. Positive regression: an NPC can lose NAV. Negative regression: no adjustment without an arena.
- **NP-05 (Medium)**: two arena models. The persisted engine arena drives NAV rows; the runner arena (`src/farmbench/runner/competitors.ts`) drives clearing/capacity/ranking in `get_competitors`, and its `advanceCompetitorArena` is used only by `src/farmbench/validity/competitors.ts`. Fix: one authority. Positive regression: ranking from persisted NAV. Negative regression: no hidden NAV exposed.
