# Stage 2: Colostrum — colostrum-neonatal-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`give_colostrum` and `manage_livestock action=colostrum` aliases, herd selection, litres/calves arguments, two-day window, reserve consumption, fed/missed counts and survival effect.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | Standalone `give_colostrum` entry and `colostrum` follow-up alias | source-verified |
| Aliases | `litres`, `calves`, `litresPerCalf` read via `numberArg` | source-verified |
| Window | `colostrumStatus` uses age ≤ `COLOSTRUM_WINDOW_DAYS = 2` | source-verified |
| Engine mutation | `giveColostrum` derives fed/missed calves from reserve capacity and calves, decrements `reserveL`, accumulates counts with year stamps | source-verified |
| Year reset | `resetColostrumForYear` clears newborn/fed/missed counts on year rollover | source-verified |
| Survival effect | `colostrumMortalityInputs` is called from `livestock-tick-helpers` on Night ticks | source-verified |
| Rejection | `VALIDATION_ERROR` with `reason` and status when the window is closed | source-verified |
| Ledger / NAV | No ledger entry is posted by either path, and no purchased colostrum lot is consumed | source-verified |

## Positive path

Feeding inside the two-day window consumes reserve, records fed calves and lowers Night neonatal mortality.

## Negative / guard path

A missed window is refused non-destructively. **CN-D:** the feeding is economically free because no replacer inventory or veterinary entry is settled. Prior CN-C (stale second-year coverage) is **closed** by `resetColostrumForYear`.

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#give_colostrum
- src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup#manageLivestockFollowups
- src/farmbench/engine/livestock-nutrition.ts#giveColostrum#colostrumStatus#colostrumMortalityInputs#resetColostrumForYear#recordHerdBirth
- src/farmbench/engine/livestock-tick-helpers.ts

## Evidence labels

**source-verified** for all rows; prior CN-C lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **CN-D (Medium):** uncosted colostrum intervention.
