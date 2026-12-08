# Stage 6: Condition follow-through

Whether weight/condition changes from a session reach welfare, growth, feed-hazard and sale value through live callers.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `track_condition mode=start|stop`, `get_welfare_report`, `manage_livestock action=inspect|reserves|feed`, `get_herd_status`. |
| Reachable | Verified | Livestock domain; tracking requires a herd. |
| Executed | Verified (symbol) | `nextBcsHistory` (`engine/livestock-depth.ts:149`) from the weigh tick and `runWeighSession`; `conditionDrift` from `engine/livestock.ts:317`; `bodyConditionScore` from `engine/livestock-tick-helpers.ts:288`. |
| Effective | Verified | `bcsTrend` is consumed by read tools (`tools/registry/foundation.ts:441`, `animal-care.ts:907,977`); `feedHazardTrigger` is called by `feedHazard` (`livestock-depth.ts:129`); a weigh session seeds or appends the buffer (`herd-work.ts:357-364`; HW-05 invalidated). |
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

Fully functional (enhancement pass). The condition helpers all have production callers and the weigh path seeds tracking itself (`engine/herd-work.ts:357-364`; `engine/livestock-depth.ts:155-161`), so HW-05 is invalidated. The cold-chain signal is not a condition helper and is covered by stage 5. Downstream sale-value effects were not runtime-probed.
