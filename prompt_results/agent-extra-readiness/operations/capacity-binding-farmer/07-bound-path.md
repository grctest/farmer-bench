# 07 Bound path

**Question:** does an activated order deduct seed exactly once at the right moment?

**Contracts:** `lat.md/scheduler.md#Work orders` / `#Scheduling loop`
(`runScheduler` consumes matching seed and posts its expense exactly once when a
queued order first binds), `lat.md/tool-domains.md#Work-order tools`.

## What works

- Seed settlement happens at **binding**, not at creation and not at
  completion. Two bind sites exist and both charge once:
  1. **Immediate bind** in `createPlantingWorkOrder`
     (`src/farmbench/tools/registry-work-order-planting.ts:1731`): after
     `maybeActivateCropWorkOrder` returns `OK` with status `active`/`reserved`,
     `consumeSeedInventoryForPlantOrder` removes the matching lot quantity and
     `postPlantingSeedExpense` posts a balanced entry (debit `seed`, credit
     `inventory` when the seed came from a lot).
  2. **Queue promotion** in `runScheduler`
     (`src/farmbench/engine/scheduler/index.ts:1465-1530`): after
     `reserveWorkOrder` + `activateWorkOrder`, the
     `seedSettlementRequired === true && seedSettled !== true` guard consumes
     the seed, posts `Crop seed use <crop> (work order <id>)`, and stamps
     `seedSettled: true`.
- Idempotency: `consumeSeedInventoryForPlantOrder` refuses a second consume for
  the same `workOrderId` via
  `state.extendedSystems.inputMarketSeedConsumption.workOrderIds`
  (`src/farmbench/engine/input-market.ts:1490-1530`); the observation exposes
  `seedSettled` per work order (`observe-views.ts` ~7355).
- A shortage at binding leaves the order queued (never partially charged) and
  reports `order_input` recovery (`scheduler/index.ts` ~1480).

## Evidence from the seed-1 probe

`probes/probe-binding-seed.seed1.ts`:

- Scenario B: after `configure_machine`, `plant_field` bound
  `row_crop_tractor_150` + `W-owner` (`status: active`); seed inventory went
  3600 → 0; `seedSettled: true`; postings were
  `["Order input seed-barley", "Crop seed expense barley (zones Z-01,Z-02)"]`.
- Scenario C: queue promotion consumed exactly 3600 once
  (`seedConsumedOnce: true`) and posted one `Crop seed use` entry.

## What is broken or missing

- **F1 — cancelling a bound order strands the seed.** Scenario B cancels the
  freshly bound order (`progressPct: 0`, no field effect yet):
  `cancel_work_order` returns `OK`/`cancelled`, but seed inventory stays at 0
  and the `Crop seed expense` posting stays in the ledger
  (`seedReversedOnCancel: false`). The cancel handler
  (`src/farmbench/tools/registry/scheduler.ts:507`) only calls `cancelWorkOrder`
  (`src/farmbench/engine/scheduler/work-orders.ts:901`) and
  `restoreTransplantBatchAfterAbandonedPlanting`; neither restores the lot nor
  reverses the ledger entry. The same is true for the auto-cancel paths
  (`scheduler/index.ts` ~2377, ~2425; `carry-over.ts` ~777; `automation.ts`
  ~645).
- The ledger reversal also has to clear the `workOrderId` from
  `inputMarketSeedConsumption.workOrderIds`, otherwise a re-plant of the same
  order cannot re-consume.

## Verdict

**Works for at-bind single deduction; fails the cancel-before-effect reversal
seam (F1).** `source-verified`, `runtime-probed`.

