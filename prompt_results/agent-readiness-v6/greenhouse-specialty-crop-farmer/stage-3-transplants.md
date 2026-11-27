# Stage 3 — Transplants (greenhouse)

**Stage verdict:** Partially functional.

**Scope:** `raise_transplants`, `plant_transplants`, normal `plant_field`; crop compatibility, batch dating/expiry, cell/capacity limits, one-time consumption, establishment bonus and work-order activation.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified | Transplant/planting tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified | Field/crop aliases. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Activation gate. |
| Handler | `src/farmbench/engine/transplants.ts#raiseTransplants` (104) | source-verified | Batch creation. |
| Engine mutation | `src/farmbench/engine/transplants.ts#useTransplantBatch` (181), `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (1344) | source-verified | One-time consumption + bonus. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Planting work orders settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Batch bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Transplant alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Batch cost posting. |

## Positive path

A ready batch is consumed once by `useTransplantBatch` through normal planting settlement, banking a capped establishment bonus on the field.

## Negative / guard path

Batch expiry and cell limits are source-verified; full-field cell scaling under `realism_v1` was not runtime-probed, so no claim is made about underpopulation.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
