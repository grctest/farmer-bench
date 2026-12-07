# Stage 6 — Clean-up

Are running accumulators and tick weights zeroed after the close so the next day cannot
double-count?

**Verdict: Functional.** Every closed cell has all six running channels, both tick weights, the
unweighted thermal sum and the thermal count reset to zero.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | Reset block in `closeNightChunks` (`grid-tick.ts:974-983`). |
| Reachable | Night close per dirty cell. |
| Executed | Always with the close. |
| Effective | `runningDayQ.* = 0`, `tickWeight = 0`, `tickWeightThermal = 0`, `thermalUnweighted = 0`, `thermalCount = 0`. |
| Observable | Next day starts from zero. |
| Settled | In-memory rasters; persisted via snapshot. |
| Repeatable | Dirty bit cleared after the chunk (`grid-tick.ts:985`). |

## Stage trace

- **Tool/schema:** none.
- **Handler:** `closeNightChunks`.
- **Engine mutation:** accumulator reset.
- **Scheduler/Night caller:** Night.
- **Persisted state/invariants:** snapshot captures post-reset state.
- **Observation/alert:** none.
- **Ledger/NAV:** prevents double counting.
- **Source symbols:** `grid-tick.ts#closeNightChunks`.
- **Evidence class:** source-verified.

Only cells in dirty chunks are reset; cells in clean chunks were already zeroed on their last close,
so no stale accumulation survives into a later close.
