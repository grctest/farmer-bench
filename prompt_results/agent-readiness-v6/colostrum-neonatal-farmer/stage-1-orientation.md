# Stage 1 — Orientation

## Stage verdict: Partially functional

`get_herd_status` publishes due births, dam-side dystocia risk, colostrum reserve/window and newborn counts, and `get_observation` adds colostrum/withdrawal alerts; the window risk is now alerted.

## Scope

Verify due births, calving dates, dystocia risk, newborns, colostrum reserve/window and mineral deficiencies are visible before the window closes.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_herd_status` foundation `*`, `get_observation` observe `*`, `track_condition` animal-care `*` | source-verified |
| Provider schema/fallback/aliases | `herdId`/`herd_id`, pagination via common keys | source-verified |
| Dispatcher validation | read-only `get_` tools callable at night | source-verified |
| Handler | `herdStatus` includes `damSideDystociaRisk(herd)` and `colostrumStatus(herd, state.clock)` (foundation.ts:239,244,309,323-337) | source-verified |
| Engine mutation | none for reads | source-verified |
| Scheduler/Night caller | gestation/birth and colostrum reserve advanced in `advanceHerdForTick` (livestock-tick.ts:492,1119-1125) | source-verified |
| Persisted state/invariants | `herd.colostrum`, `herd.breeding`, checked by `assertLivestock`/`assertExpansionState` | source-verified |
| Observation | `domainObservationAlerts` emits `colostrum:window` with `give_colostrum` and `withdrawal:` alerts (observe-alerts.ts:1218-1233) | source-verified |
| Ledger/NAV/scoring | none for reads | source-verified |

## Positive path

An agent sees un-fed newborns with `give_colostrum` enabling tool, active withdrawal ticks, dam-side dystocia risk and colostrum reserve before the two-day window closes.

## Negative/guard path

No birth in the window yields `windowOpen:false`; missing sire weight still yields a dam-side risk in `get_herd_status` but not in the Night tick (stage 5).

## Findings

- v4 lead CN-06 (no window alert) is closed in current source (observe-alerts.ts:1218-1229). No new stage-specific defect.

Source label: source-verified throughout. No runtime probe was run.
