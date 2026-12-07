# Stage 6: Condition follow-through

Whether weight/condition changes from a session reach welfare, growth, feed-hazard and sale value through live callers.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `track_condition mode=start|stop`, `get_welfare_report`, `manage_livestock action=inspect|reserves|feed`, `get_herd_status`. |
| Reachable | Verified | Livestock domain; tracking requires a herd. |
| Executed | Verified (symbol) | `nextBcsHistory` (`engine/livestock-depth.ts:149`) from the weigh tick and `runWeighSession`; `conditionDrift` from `engine/livestock.ts:317`; `bodyConditionScore` from `engine/livestock-tick-helpers.ts:288`. |
| Effective | Partial | `bcsTrend` is consumed by read tools (`tools/registry/foundation.ts:441`, `animal-care.ts:907,977`); `feedHazardTrigger` is called by `feedHazard` (`livestock-depth.ts:129`). A weigh session can only append to an already-started buffer (HW-05). |
| Observable | Verified | `bcsTrend`, `conditionDrift`, welfare report, feed-hazard lot notice. |
| Settled | Verified | BCS history bounded to 14 entries (`:159-161`). |
| Repeatable | Verified | `track_condition start|stop` controls the buffer. |

## Trace

- Public tool/action: `track_condition`, `get_welfare_report`, `manage_livestock action=inspect|reserves|feed`.
- Registration/availability: livestock domain.
- Handler: foundation/animal-care/registry-livestock entries.
- Engine mutation: `conditionScoreHistory`, reserves.
- Scheduler/Night caller: `advanceHerdForTick` (`engine/livestock-tick.ts:1696`).
- Persisted state/invariants: BCS history (≤ 14), reserves.
- Observation/alert: welfare and feed-hazard notices.
- Ledger/NAV: condition feeds reserve/growth paths; sale value via herd value.
- Source symbol: `src/farmbench/engine/livestock-depth.ts#nextBcsHistory`.
- Evidence class: source-verified.

## Verdict

Partially functional. The condition helpers all have production callers (HW-04's resolved note holds), but the weigh path cannot start tracking and the cold-chain signal does not reach them.
