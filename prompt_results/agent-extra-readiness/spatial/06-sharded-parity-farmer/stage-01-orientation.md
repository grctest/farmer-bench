# Stage 1: Orientation

Under a fixed seed, which close path does a run use, and is there a tool that varies worker
count?

| Gate | Status |
| --- | --- |
| Exposed | Yes (performance profile / bench) |
| Reachable | Yes, from validity/bench code |
| Executed | Not re-probed |
| Effective | n/a (orientation) |
| Observable | Yes |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: no public tool exposes a worker-count knob; the only shard-count control is
  the internal `shardCount` argument (`pool.ts:69`) used by the profile and the parity
  notice.
- Registration/availability: `runPerformanceProfile` (`validity/performance.ts:400`) is the
  named harness entry.
- Handler: the live Night close is `applyGridTickToState` driving `closeDayCell`
  (`grid-tick.ts:969`), not either parallel close.
- Engine mutation: none for the parity harness.
- Scheduler/Night caller: the parallel closes are called from the performance profile
  (`performance.ts:433`, `:437`, `:470`) and from the opt-in parity notice
  (`grid-tick.ts:1023-1027`).
- Persisted state/invariants: none.
- Observation/alert: profile output rows.
- Ledger/NAV: none.
- Source symbol: `performance.ts:400`, `pool.ts:66`.
- Evidence class: source-verified.
