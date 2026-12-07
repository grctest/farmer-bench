# Gate 1 — Triggerable and reachable

**Verdict: Fully functional (source-verified).**

A failure can be created through public actions or Night paths, and the contract
surfaces are reachable from the standard opening.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task` (care), `manage_livestock`, `manage_dairy`, `manage_storage`/`dry_batch`, `start_work_order`, `sell_product`; schemas in `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration / availability predicate | `TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools` (`src/farmbench/tools/registry.ts`) |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` / `#invokeToolCore` |
| Engine mutation | `src/farmbench/engine/care.ts#recordCareTask`, `src/farmbench/engine/drying.ts#dryGrainLot` |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | `HerdState`, `InventoryLotState`, `FieldState` (`src/farmbench/engine/state/*`) |
| Observation / alert | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Recovery action | `recordTreatment`, `dryGrainLot`, repair/cleanup tools |
| Buyer / disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Exact source symbol | `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest` |
| Evidence class | source-verified |

## Notes
`CARE_TASK_SPECS` (`care.ts:58`) publishes 16 husbandry actions; `wetHoldingClockAtHarvest`
(`drying.ts:1265`) stamps a wet-holding clock only when a lot is wetter than its handling
profile's safe moisture and a positive holding window exists. Both have live callers in the
registry/Night path.
