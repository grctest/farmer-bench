# Stage 1 — Orientation

Are due births, calving dates, dystocia risk, newborns, colostrum reserve/window
and mineral deficiencies visible before the window closes?

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_herd_status` (`foundation.ts:136`), `get_observation` |
| Reachable | Pass (source) | Read tools |
| Executed | Pass (source) | `herdStatus` (`foundation.ts:254`) |
| Effective | Pass (source) | `colostrum`, `minerals`, dystocia risk fields published |
| Observable/recoverable | Pass (source) | `windowOpen`, `ageDays`, `reserveL`, `calvesFed/Missed`, `newborns` |
| Settled/durable | n/a | Read stage |
| Repeatable/economical | n/a | — |

## Trace

- **Tool/schema.** `get_herd_status(detail=herd|cohort|individual, ...)`.
- **Handler.** `herdStatus` builds `colostrum = colostrumStatus(herd, clock)`
  (`foundation.ts:364`), `minerals = mineralStatus(herd, clock)` (419) and
  `dystociaRisk = damSideDystociaRisk(herd)` (359).
- **Engine mutation.** None.
- **Scheduler/Night caller.** None.
- **Persisted state/invariants.** Reads `herd.colostrum`, `herd.minerals`.
- **Observation/alert.** Colostrum/mineral status; `give_colostrum` named when a
  window is open (`foundation.ts:485`).
- **Ledger/NAV.** No settlement.
- **Source symbols.** `colostrumStatus` (`livestock-nutrition.ts:351`),
  `mineralStatus` (186), `damSideDystociaRisk`.
- **Evidence class.** source-verified.

Stage verdict: **source-supported, runtime not re-probed.**
