# Stage 2 - Colostrum

Trace `give_colostrum` and `manage_livestock action=colostrum` aliases: herd selection, litres/calves arguments, two-day window, reserve consumption, fed/missed counts, and survival effect.

Verdict: **Functional** with no cash trace (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Standalone `give_colostrum` registered once in `PLACEHOLDER_TOOLS` (`src/farmbench/tools/registry/foundation.ts:181-186`, action `colostrum`), dispatched to `manageLivestock(state, {action:'colostrum'})` (`foundation.ts:1120-1122`). `manage_livestock` handles the same action through `registry-livestock-followups.ts:1589-1591` (`colostrum`, `give_colostrum`, `feed_colostrum`). |
| Phase | Registry phase is `*` for the standalone entry, but reflection admits only read-only tools (`src/farmbench/runner/dispatcher.ts:524-542`) and `give_colostrum` is not marked read-only, so it is correctly excluded from reflection; it remains available in M/A/E. |
| Aliases | Herd id via `herdId`/`herd_id` normalization; `litres`, `calves`, `litresPerCalf` read by `giveColostrum` (`livestock-nutrition.ts:434-510`). |
| Reachable | Needs a herd with an open window; otherwise `VALIDATION_ERROR` with the status and reason "no birth inside the colostrum window" (`registry-livestock-followups.ts:930-940`). |
| Executed | `giveColostrum` computes capacity from reserve and `litresPerCalf` (min 0.1), caps fed calves at newborns, counts missed calves, decrements `reserveL`, increments `calvesFed`/`calvesMissed`, and records a chain audit row (`livestock-nutrition.ts:460-510`; `registry-livestock-followups.ts:944-962`). |
| Window | `COLOSTRUM_WINDOW_DAYS = 2` (`livestock-nutrition.ts:38`); `windowOpen` requires `0 <= ageDays <= 2` from the last birth stamp, with negative ages closed (`:351-372`); `resetColostrumForYear` clears coverage on a year rollover (`:393-408`). |
| Survival effect | `colostrumMortalityInputs` returns `neonatalCover = calvesFed/newborns` and `newbornShare = newborns/head` inside the window (`:375-391`), consumed by `herdSufficiency` and priced as `newbornShare * (1 - cover) * 0.02` neonatal mortality (`src/farmbench/engine/livestock-tick-helpers.ts:332-345`). |
| **Cash/inventory** | **None**: `giveColostrum` posts no ledger entry and consumes no replacer lot; the reserve is minted at birth as `litter * COLOSTRUM_LITRES_PER_CALF` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1530-1540`; `src/farmbench/engine/livestock-tick.ts:1832-1840`). (CN-D) |

## Trace

- Birth -> `recordHerdBirth(herd, clock, reserveL)` -> reserve and newborns set.
- `give_colostrum { herdId, calves, litres }` -> `giveColostrum` -> reserve falls, fed rises -> `colostrumMortalityInputs` -> lower neonatal mortality at the next Night tick.
- Missed: if reserve x capacity < requested calves, `missedCalves > 0` and the chain audit is `missing`.
