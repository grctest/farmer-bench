# Stage 5: Caller trace

Are both paths reached only from bench/validity code, or from the runner tick?

| Symbol | Live callers | From runner tick? |
| --- | --- | --- |
| `nightCloseSync` | `performance.ts:433`; `grid-tick.ts:1023` | Only the opt-in parity notice |
| `nightCloseShardedInline` | `performance.ts:437`, `:470`; `grid-tick.ts:1024` | Only the opt-in parity notice |
| `verifyNightCloseParity` | none | No |
| `referenceNightClose` | `nightCloseSync` (`pool.ts:49`) | Indirect |
| `hashF32` | `performance.ts:434`, `:448` | No |

## Trace

- Registration/availability: all exported.
- Engine mutation: none of these touch state.
- Scheduler/Night caller: `shardParityNoticeForEntry` runs inside
  `applyGridTickToState` only when `shardParityCheckEnabled` is set
  (`grid-tick.ts:1116-1124`); the notice is diagnostic.
- Persisted state/invariants: none.
- Source symbol: as in the table.
- Evidence class: source-verified (`rg` over `src`).

`verifyNightCloseParity` (`pool.ts:134`) has no live caller; recorded as SP-03.
