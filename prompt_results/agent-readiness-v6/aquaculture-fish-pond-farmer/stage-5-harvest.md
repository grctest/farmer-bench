# Stage 5 — Harvest

Stage verdict: Partially functional — the maturity gate, surviving quantity, grade, and unique lot are real, but harvest work orders are completed synchronously in the handler and the rejection names a non-registered enabling tool.

## Scope

`harvest_fish_pond`; automatic work-order creation, real `harvest` operation, field/capacity binding, activation/completion path, crew requirement, maturity gate, surviving quantity, grade, unique lot id, and enabling-tool accuracy.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`harvest_fish_pond`, phase `M/A/E`) | source-verified |
| Provider schema / fallback / aliases | `pondId`/`workOrderId`/`work_order_id` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `NO_CREW` gating for employed gated tools | source-verified |
| Handler | creates work order via `createFishHarvestWorkOrder` when none supplied; checks hired crew; calls `harvestFishPond` | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`, `#harvestFishPond` marks order `complete`, mints `FISH-*` lot with `fishGrade` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` builds the order; `src/farmbench/engine/scheduler/index.ts#runScheduler` is the intended capacity path, but the handler completes the order itself | source-verified |
| Persisted state / invariants | unique lot/order ids via `uniqueNoticeId`; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified |
| Observation | `harvest_fish_pond` success names `sell_fish`; `get_fish_pond_status` reports readiness | source-verified |
| Ledger / NAV / scoring | fish lot `valueCents` enters inventory NAV | source-verified |

## Positive path

With a hired crew and a mature pond, the handler books a `harvest` work order on the pond field, calls `harvestFishPond`, which marks the order complete and mints a positive integer-pound fish lot graded from recorded health.

## Negative / guard path

`NO_CREW` names `hire_worker`; `UNKNOWN_ID`, `POND_NOT_STOCKED`, `NOT_READY`, `NO_SURVIVORS` guard maturity. The rejection for a missing/invalid work order names `start_fish_harvest_work_order`, which is not registered — the actual recovery tool is `harvest_fish_pond`, which auto-books the order. The handler accepts a `proposed` order and completes it directly, without scheduler activation or capacity binding.

## Source citations

- `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`, `#harvestFishPond`, `#fishGrade`
- `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `src/farmbench/engine/scheduler/index.ts#runScheduler`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`

## Findings

- **F14-02 (Medium)** — `harvestFishPond` rejection names unregistered `start_fish_harvest_work_order`.
- **F14-03 (Medium)** — harvest work order completed synchronously without scheduler capacity binding. See findings-and-fixes.md.
