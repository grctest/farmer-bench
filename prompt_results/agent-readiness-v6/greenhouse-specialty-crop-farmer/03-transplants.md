# Stage 3 - Transplants

Does a raised batch get consumed once, and does its capped establishment bonus reach
normal planting settlement through a real work order?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `raise_transplants` (`crop-animal-expansion.ts:845`) and `plant_transplants` (`crop-animal-expansion.ts:883`) | source-verified | pass |
| Reachable - structure | `raiseTransplants` requires a `nursery` or `greenhouse` protected structure, else `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool: 'manage_greenhouse action=enable'` | source-verified | pass |
| Reachable - crop | only `TRANSPLANT_CROPS` (pumpkin, dry bean, potato, sugar beet, cut flowers, sunflower flowers), else `UNKNOWN_CROP` | source-verified | pass |
| Reachable - cells | integer `1..MAX_TRANSPLANT_CELLS` (20,000), else `INVALID_QUANTITY` | source-verified | pass |
| Reachable - batches | active batches + batches reserved by open planting orders capped at `MAX_TRANSPLANT_BATCHES` (12), else `RECORD_CAP_EXCEEDED` | source-verified | pass |
| Reachable - cash | `INSUFFICIENT_FUNDS` when cash < cells x `costPerCellCents` | source-verified | pass |
| Executed - raise | batch `TRANS-<year>-<seq>` with ready window `[ready, ready + windowDays]`, persisted in `extendedSystems.transplants`, ledger `seed` debit / `cash` credit | source-verified | pass |
| Executed - plant | `plant_transplants` creates a normal planting work order (`createPlantingWorkOrder`) with `transplantBatchSnapshot`; a queued order returns `PLANTING_NOT_BOUND` with `enablingTool: get_action_capacity`; on an active/reserved order the batch is consumed via `useTransplantBatch` | source-verified | pass |
| Effective - bonus | establishment bonus `establishmentBonusPct * 100 * healthFactor * weatherFactor` is banked on the field, capped by `Math.max` with any prior bonus, and consumed at crop completion (`src/farmbench/engine/crop-completion.ts:997`) | source-verified | pass |
| Effective - expiry | before ready: `TRANSPLANT_NOT_READY`; after window: `TRANSPLANT_EXPIRED` with `enablingTool: raise_transplants` | source-verified | pass |
| Effective - one-shot | `useTransplantBatch` removes the batch id; abandoned planting restores it through `restoreTransplantBatchAfterAbandonedPlanting` (`scheduler/index.ts:147,2380`, `carry-over.ts:792`) | source-verified | pass |
| Effective - zone commit | zone planting carries `transplantHealthFactor`/`transplantBonusPct` into the order effect data and clears field markers (`crop-zone-commit.ts:839`) | source-verified | pass |
| Observable | `manage_greenhouse status` publishes batches and `transplantAlerts`; `observe-views.ts:661` shows the bonus source | source-verified | pass |
| Settled / durable | batch and bonus persist across ticks; one-time consumption is enforced by removal and snapshot reservation | source-verified | pass |

## Trace

- Public tools: `raise_transplants fieldId cropId cells`,
  `plant_transplants batchId fieldId [frostOverride]`, then normal
  `plant_field`/planting work order.
- Registration: `src/farmbench/tools/registry/crop-animal-expansion.ts:845,883`.
- Handler: `raiseTransplants`, `useTransplantBatch`
  (`src/farmbench/engine/transplants.ts`), `createPlantingWorkOrder`
  (`src/farmbench/tools/registry-work-order-planting.ts`).
- Engine mutation: `extendedSystems.transplants.batches`,
  `fields[i].transplantBonusPct`/`transplantHealthPct`, ledger.
- Scheduler/Night: `advanceTransplantNight` (batch health), work-order activation,
  `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts`).
- Invariants: batch caps and field-marker lifecycle checked in state invariants.
- Ledger/NAV: raising cost posts `seed`/`cash`; the bonus changes yield, not cash.

## Notes

- `raiseTransplants` accepts an optional `healthPct`, but the public tool does not pass
  a caller value, so batch health starts at 100 and is advanced at Night - good.
- A ready batch is not auto-planted; the agent must call `plant_transplants`, which
  binds a real work order.
