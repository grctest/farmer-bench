# Stage 2: Colostrum — colostrum-neonatal-farmer

## Stage verdict

Partially functional (Medium CN-D)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Standalone `give_colostrum` + `manage_livestock action=colostrum` aliases | source-verified |
| Reachable | Herd, reserve, window prerequisites | source-verified |
| Executed | `giveColostrum` mutates reserve + fed/missed counts | source-verified |
| Effective | Two-day window changes neonatal mortality; no cash trace | source-verified |
| Observable | Fed/missed/litres returned | source-verified |
| Settled | No ledger/lot posting (CN-D) | source-verified |
| Repeatable | Counters reset across years | source-verified |

## Trace (source-verified)

`give_colostrum` routes to state-derived `COLOSTRUM_WINDOW_DAYS = 2` logic that changes live mortality, with partial/missed feeding counted and counters reset at year rollover (CN-A closed). But neither the foundation nor follow-up handler posts a ledger entry or consumes a replacer lot (CN-D).

## Positive path

A fed calf within the window improves survival and reports fedCalves/litresUsed.

## Negative / guard path

A missed window produces no charge and no survival boost; no lot is consumed (CN-D).

## Exact source symbols

- `engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS#giveColostrum#colostrumMortalityInputs`
- `tools/registry/foundation.ts#give_colostrum`
- `tools/livestock/registry-livestock-followups.ts#colostrumFollowup`

## Stage finding

**CN-D (Medium):** intervention has no cash trace.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) CN-D map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
