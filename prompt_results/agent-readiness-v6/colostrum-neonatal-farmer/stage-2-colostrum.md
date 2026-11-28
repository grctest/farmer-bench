# Stage 2: Colostrum — colostrum-and-neonatal farmer

## Stage verdict

Partially functional (source-verified), with Medium CN-D for missing cost trace.

## Scope

`give_colostrum` and `manage_livestock action=colostrum` aliases: herd selection, litres/calves args, two-day window, reserve consumption, fed/missed counts and survival effect.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Standalone `give_colostrum` registration (order) and `colostrum` action aliases (`colostrum`, `give_colostrum`, `feed_colostrum`) | source-verified |
| Schema | `litres`/`calves`/`litresPerCalf` aliases | source-verified |
| Reachable | Herd with colostrum reserve inside the window | source-verified |
| Executed | `giveColostrum` consumes reserve and sets fed/missed counts; survival effect wired | source-verified |
| Effective | `COLOSTRUM_WINDOW_DAYS = 2`; `resetColostrumForYear` rolls over | source-verified |
| Observable | Window status and chain audit published | source-verified |
| Settled | No ledger entry; no replacer lot consumed | source-verified |
| Repeatable | Second feeding bounded by reserve/window | source-verified |

## Positive path

A timely feeding consumes reserve, increments fed calves and improves neonatal survival.

## Negative / guard path

Outside the window returns `VALIDATION_ERROR` with reason; zero reserve yields missed calves. **CN-D:** the intervention posts no cash/cost.

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#give_colostrum (line 892)
- src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup#FOLLOWUP_ALIASES (lines 1387-1389)
- src/farmbench/engine/livestock-nutrition.ts#giveColostrum#colostrumStatus#COLOSTRUM_WINDOW_DAYS#resetColostrumForYear#colostrumMortalityInputs

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **CN-D (Medium):** no ledger/cost trace for colostrum.
