# Stage 2 — Colostrum

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do `give_colostrum` and `manage_livestock action=colostrum` aliases handle herd selection, litres/calves, the two-day window, reserve consumption, fed/missed counts and survival effect?

## Trace

| Element | Value |
|---|---|
| Public tools | `give_colostrum` (`foundation.ts:181`); `manage_livestock` action `give_colostrum` routed by `src/farmbench/tools/livestock/registry-livestock.ts` (`give_colostrum` in the action list at line 232) → `src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup` (table entry line 1601) |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` (line 382), `#giveColostrum` (line 465), `#recordHerdBirth` (line 441), `#colostrumMortalityInputs` (line 406) |
| Window | `COLOSTRUM_WINDOW_DAYS = 2` (line 38) from the recorded birth stamp; closed when the stamp is ahead of the clock; `resetColostrumForYear` resets at year rollover |
| Mutation | `giveColostrum` decrements `reserveL`, increments `calvesFed`/`calvesMissed`, stamps `lastFedYearIndex`/`lastFedDay`; it returns `allowed` plus a reason (`colostrum fed within the newborn window`, `no colostrum reserve available`, `partial colostrum feeding; some calves missed`, `no birth inside the colostrum window`) |
| Survival | `colostrumMortalityInputs` is consumed by `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (line 1290) and `src/farmbench/engine/livestock-tick-helpers.ts` (line 310) into the mortality terms |
| Persisted state | `herd.colostrum` only |
| Observation/alert | colostrum block in `get_herd_status`; enabling tool `give_colostrum` |
| Ledger/NAV | **none** — no posting, no inventory lot, no replacer consumption |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass for survival (mortality inputs are live); Observable pass; Settled **fail** (no cash trace); Repeatable pass.

## Gap (CN-D)
Feeding colostrum is economically free: it consumes no replacer lot and posts no ledger entry, even though it changes newborn survival. Fix in [findings-and-fixes.md](findings-and-fixes.md).
