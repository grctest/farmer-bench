# Stage 3 — Planting execution

`plant_field` (`*`) with seed units, machine and operator; proposed/queued/active states; seed consumption; intended planting day; scheduler completion.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | one entry `field-work.ts:273`, `phase: '*'` |
| Reachable | pass | conflicts guarded: `FIELD_OCCUPIED`, `FIELD_CROP_WORK_PENDING`, `PLOW_REQUIRED`, `FROST_RISK` |
| Executed | pass | `createPlantingWorkOrder` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder` (`registry-work-order-planting.ts:1562`) |
| Effective | pass | seed consumed only when bound: `isBoundWorkOrder` checks `active`/`reserved` (`:106-110`), consumption at `:1574` |
| Observable/recoverable | pass | `QUEUED` keeps seed; shortage returns `enqueue` recovery via `requireSeedInventoryForPlantOrder` (`:1516`) |
| Settled/durable | pass | `markPlantingSeedSettled` persists `seedSettled` (`:171`) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `plant_field` action `plant`, domain `field_work`.
- Registration/availability: sole registration; no `available` predicate.
- Handler: `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`).
- Engine mutation: seed inventory debit + ledger post in `postPlantingSeedExpense` (`:464`); completion in `applyCropWorkOrderCompletion` (`crop-completion.ts`).
- Scheduler/Night caller: `maybeActivateCropWorkOrder` (`registry-work-orders.ts`) and `activateOperationWorkOrder`.
- Persisted state/invariants: `effectData.seedSettled`, `seedInventoryRequired`, `seedExpenseCents`.
- Observation/alert: warnings (`cold_seedbed`, `population_out_of_band`, `past_final_planting`), recovery enabling tools.
- Ledger/NAV: seed expense posted once at binding; queued order pays nothing.
- Source symbols: `createPlantingWorkOrder` `registry-work-order-planting.ts:577`; `maybeActivateCropWorkOrder` (import `:92`).
- Evidence class: source-verified.

The double-charge hazard is handled: seed leaves inventory only after `isBoundWorkOrder` is true, so a queued order that activates later consumes seed exactly once.

Verdict: **Fully functional** (source-verified).
