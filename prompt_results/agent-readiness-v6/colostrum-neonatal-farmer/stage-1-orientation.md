# Stage 1: Orientation — colostrum-neonatal-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_herd_status` and `get_observation` exposing due births, calving dates, dystocia risk, newborns, colostrum reserve/window and mineral deficiencies before the window closes.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `give_colostrum` (`livestock`, `colostrum`, order 132); `get_herd_status` and `get_observation` reads are provider-visible | source-verified |
| Risk read | `herdStatus` publishes `damSideDystociaRisk(herd)` | source-verified |
| Colostrum read | `colostrumStatus` publishes window, reserve, newborns and coverage from `COLOSTRUM_WINDOW_DAYS = 2` | source-verified |
| Minerals | `mineralStatus`/`mineralBalanceReport` are state-derived | source-verified |
| Observation | `buildObservation` projects herd care/health seams with enabling tools | source-verified |
| Hidden truth | Gestation and birth dates are persisted herd state, not caller-supplied at read time | source-verified |
| Ledger / NAV | Reads post nothing | source-verified |

## Positive path

An agent reads an imminent calving, its dam-side dystocia risk, a live colostrum window and a state-derived mineral report, then acts.

## Negative / guard path

A herd with no birth inside two days has `windowOpen: false`, so feeding is refused. Prior CN-A (risk published but unused) is **closed** in current source.

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#herdStatus#give_colostrum
- src/farmbench/engine/care.ts#damSideDystociaRisk
- src/farmbench/engine/livestock-nutrition.ts#colostrumStatus#COLOSTRUM_WINDOW_DAYS
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
