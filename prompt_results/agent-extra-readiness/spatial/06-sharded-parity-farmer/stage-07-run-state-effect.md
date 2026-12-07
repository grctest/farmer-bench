# Stage 7: Run-state effect

Does either close path mutate canonical run state, or is it purely a benchmark computation?

| Gate | Status |
| --- | --- |
| Exposed | n/a |
| Reachable | n/a |
| Executed | Source-verified |
| Effective | None (by design) |
| Observable | n/a |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: engine functions returning `NightCloseResult` (`pool.ts:39-43`).
- Registration/availability: `pool.ts:47`, `:66`.
- Handler: reads `rasters`, `herd`, `layers`, `cellsPerField`; allocates only local partial
  arrays.
- Engine mutation: **none**. No `FarmState` is passed or returned.
- Scheduler/Night caller: the profile and the notice hold no run reference; the notice only
  builds a `NoticeState` from the result (`grid-tick.ts:1010-1040`).
- Persisted state/invariants: unaffected.
- Observation/alert: the parity notice is appended to `state.notices` by the tick, which is
  the only state change and happens in the normal notice path.
- Ledger/NAV: none.
- Source symbol: `pool.ts:47-104`.
- Evidence class: source-verified.

There is no "stateHash across close path" question the source can support; both paths are
pure. This matches `lat.md/validity.md:59`.
