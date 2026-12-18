# Stage 7 — Bound path: is seed deducted exactly once at the right moment?

**Verdict: WORKS for "exactly once at binding"; BROKEN for cancellation (seed is stranded).**

## Works

Two distinct consumers, both reachable and once-only:

1. **At tool binding.** `createPlantingWorkOrder` calls `maybeActivateCropWorkOrder(...,
   requireRunnable: true)` and, only if `isBoundWorkOrder(result)` (`active`/`reserved`), calls
   `consumeSeedInventoryForPlantOrder` (`registry-work-order-planting.ts:1661-1682`), posts the
   seed expense (`:1717-1726`) and stamps `effectData.seedSettled = true` via
   `markPlantingSeedSettled` (`:226-241`, `:1704-1716`, `:1734-1736`).
2. **At scheduler binding.** For orders still unsettled, `runScheduler` reserves and activates the
   order (`scheduler/index.ts:1416-1417`) **before** consuming seed (`:1441-1503`), so a capacity
   shortfall (`:1378-1403`) or seed shortage (`:1465-1475`) leaves the order queued with no charge.
   It stamps `seedSettled: true` on the dispatched order (`:1500-1503`).

`src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` (`:1489-1548`) is
idempotent per work-order id: `inputMarketSeedConsumption.workOrderIds` (`:1495-1506`, `:1534-1536`)
returns `ALREADY_CONSUMED` on a second call, so the two paths above cannot double-charge.

## Broken / missing for an AI agent — the stranded-seed seam

`src/farmbench/engine/scheduler/work-orders.ts#cancelWorkOrder` (`:865-874`) only calls
`withReleasedBindings` — it sets `status: 'cancelled'` and clears machine/operator. It does **not**:
- restore the consumed seed lot quantity/value (no reversal of `consumeSeedInventoryForPlantOrder`);
- post a reversing ledger entry for the `seed`/`cash` or `seed`/`inventory` pair
  (`scheduler/index.ts:1484-1495`, `registry-work-order-planting.ts:1717-1726`);
- remove the id from `inputMarketSeedConsumption.workOrderIds`, which the invariant hub keeps
  append-only (`state/invariants-extra.ts:2758-2764`).

`ALLOWED.active` includes `'cancelled'` (`work-orders.ts:566-574`), and the public tool
`registry/scheduler.ts#cancel_work_order` (`:500-546`) calls `cancelWorkOrder` directly, only
restoring transplant batches (`restoreTransplantBatchAfterAbandonedPlanting`, `:534`) — never seed.
The Night auto-cancel paths also call it (`scheduler/index.ts:2360` stale paused, `:2412` overdue;
`carry-over.ts:757`). **Result:** a bound plant order cancelled before any field effect lands
leaves seed gone and cash/inventory debited; replanting the field charges a second lot. This is the
suspected seam in the audit prompt, confirmed.

## Fix

Persist the consumed lot ids/value on the order (`effectData.seedConsumption`), and on
`cancelWorkOrder`/`failWorkOrder` (or a dedicated refund helper called by all three cancel call
sites) restore inventory and post a keyed reversing entry
(`postOnceKeyedLedgerEntry`, key `seed:plant:<orderId>`), removing the id from
`inputMarketSeedConsumption.workOrderIds`. Add a create→bind→cancel→replant inventory test.
