# Gate 5 — Persistent (swine)

Swine health, care, disease, withdrawal, debt and grade history survive ticks, phases and the day-365 rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `end_day`/Night tools advance time while the `get_herd_status` and `get_herd_health_status` tool entries read the same persisted herd; no public "reset herd" tool exists in `TOOL_REGISTRY`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| Registration/availability predicate | `clockOrdinal` uses `yearIndex * 365 + day`, so stamps are absolute and do not wrap to zero at rollover; `advancePhase` increments `yearIndex` and sets `day: 1` without clearing herd state. | `src/farmbench/engine/care.ts#clockOrdinal`; `src/farmbench/engine/clock.ts#advancePhase` |
| Handler | `advanceHerdForTick` returns a new `HerdState` carrying disease, debt, procedures and movements forward; purchase cap is re-derived from all persisted herds each buy. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| Engine mutation | `daysSinceFed`/`daysSinceWater` keep exact stamp ages across years; `withdrawalTicksRemaining` uses `start + withdrawal - currentTick`; `vaccinateHerd` keeps five one-year dated records. | `src/farmbench/engine/care.ts#daysSinceFed`, `#daysSinceWater`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`; `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` |
| Scheduler/Night caller | `createLivestockSystem` and `createLaborSystem` run each tick with no year-boundary reset branch in the audited chain. | `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/labor-system.ts#createLaborSystem` |
| Persisted state | `HerdState.id` is a persisted id, not a catalog alias; `movements` retains the earliest purchase row under `HERD_MOVEMENT_CAP = 256` so the six-day `ARRIVAL_STANDSTILL_DAYS` remains provable next year. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`; `src/farmbench/engine/livestock-husbandry.ts#ARRIVAL_STANDSTILL_DAYS` |
| Observation/alert | `get_herd_status` surfaces old care ages and `neglected` after rollover; `standstill_status` reports remaining quarantine/withdrawal days. | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/engine/care.ts#careStatus` |
| Recovery action | A next-year gilt purchase is a new `HerdState` with its own movement row; it does not erase the old herd's disease record because `quarantineHerd` and sale gate read the specific herd. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Buyer/disposal gate | `livestockSaleGate` re-checks standstill, quarantine and withdrawal from persisted rows at sale time in any year; `IGNORED_MOVEMENT_CLEAR_FLAGS` refuses caller-supplied clear flags. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` |
| Ledger/NAV settlement | `postLedgerEntry` and `computeNav` read cumulative ledger/history rather than per-year snapshots; `assertNavBreakdownReconciles` guards replay consistency. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#assertNavBreakdownReconciles` |

MISSING — a dedicated persisted pork carcass-grade history field: `processorDeliveryAcceptance` defaults `grade` to `'A'` when no grade is supplied and no swine grade writer exists, so "carcass grade history" persists only as welfare/weight/procedure seams, not as a pork grade. Recorded as finding SW-01.

Verdict: Fully functional (with grade-history caveat recorded in gate 8 and finding SW-01)
Evidence class: source-verified
