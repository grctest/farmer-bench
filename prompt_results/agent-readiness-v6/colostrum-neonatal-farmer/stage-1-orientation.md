# Stage 1: Orientation — colostrum-and-neonatal farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`get_herd_status` and `get_observation`: due births, calving dates, dystocia risk, newborns, colostrum reserve/window and mineral deficiencies before the window closes.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single herd-status/observation registrations | source-verified |
| Reachable | Herd prerequisite; active livestock domains | source-verified |
| Executed | `herdStatus` builds `colostrum`, `minerals`, `dystociaRisk` | source-verified |
| Effective | `colostrumStatus`, `mineralStatus`, `damSideDystociaRisk` from state/clock | source-verified |
| Observable | `COLOSTRUM_WINDOW_OPEN` alert names `give_colostrum`; `CALVING_RISK` names `manage_livestock action=assist_birth` | source-verified |
| Settled | Read-only | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

Before the window closes, an agent sees newborns un-fed, reserve litres, mineral flags and dystocia risk with enabling tools.

## Negative / guard path

No birth yields `windowOpen: false` and no colostrum alert; closed mineral flags stay neutral.

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#herdStatus (lines 294-410)
- src/farmbench/engine/livestock-nutrition.ts#colostrumStatus#mineralStatus
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
