# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are due births, calving dates, dystocia risk, newborns, colostrum reserve/window and mineral deficiencies visible before the window closes?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `get_observation`, `give_colostrum` (`foundation.ts:181`) |
| Registration | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| Handler | `herdStatus` → `colostrumStatus(herd, clock)`, `damSideDystociaRisk(herd)`, `mineralStatus(herd, clock)`, breeding state |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` (window open only inside `COLOSTRUM_WINDOW_DAYS = 2` and when the birth stamp is not ahead of the clock), `#mineralStatus` |
| Persisted state | `herd.colostrum` (`lastBirthYearIndex`, `lastBirthDay`, `reserveL`, `calvesFed`, `calvesMissed`, `newborns`), `herd.minerals` |
| Observation/alert | herd status row includes colostrum, minerals, calving due, breeding state; alerts name `give_colostrum` |
| Ledger/NAV | read-only |
| Invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
