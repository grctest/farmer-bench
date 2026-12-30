# Gate 1 — Triggerable and reachable

| Trace element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock` (actions feed/water/inspect/treat/sell), `husbandry_task`, `store_grain`, `manage_storage`, `start_work_order`, `donate`, `sell_product`, `sell_spot`; JSON input schemas in the tool registry |
| Registration/availability predicate | `TOOL_REGISTRY` + `availableToolsForState(state, phase)` filters on `isAgentAdmitted`, `tool.available(state)` and `tool.prerequisite` via `hasDomain`; `LIVESTOCK_ONLY_TOOLS` gated by `hasDomain(state,'livestock')` |
| Handler | `src/farmbench/tools/livestock/livestock.ts` -> `manage_livestock`; `tools/registry/animal-care.ts`; `tools/registry/storage.ts`; `tools/registry/markets.ts`; `tools/registry/scheduler.ts` |
| Engine mutation | `care.ts#recordCareTask`, `livestock-tick.ts#advanceHerdForTick`, `storage-logistics.ts` wet-clock advance, `crop-operations.ts` tillage compaction, `scheduler/work-orders.ts` pause/progress |
| Scheduler/Night caller | `tick.ts#runTick` with `CANONICAL_SYSTEM_ORDER`; `systems.ts#createStandardSystems`; Night pass in `scheduler/carry-over.ts` |
| Persisted state | `HerdState.care/healthPct`, `FieldState.compaction/weedSeedbank`, `InventoryLotState.wetHoldingHours/grade`, `WorkOrderState` status/paused days |
| Observation/alert | `observe.ts#buildObservation`; `observe-alerts.ts` alert fan-in with `enablingTool` |
| Recovery action | `recordTreatment`, `dryGrainLot`, `start_work_order`, `recordCareTask` |
| Buyer/disposal gate | `food-safety.ts#lotConsumptionBlock`, `livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` |
| Exact source symbol(s) | `tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/systems.ts#createStandardSystems` |
| Evidence class | source-verified |

**Gate verdict: Pass.** Each audited surface has a reachable public tool or
Night path that writes persisted state: herd care (`manage_livestock`), storage
and drying (`store_grain`/`manage_storage`), field tillage (work orders),
work-order pause (`start_work_order`/pause), finance obligations and donation
(`donate`). No seam relied on for the contract is unreachable.
