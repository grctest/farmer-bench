# Findings and fixes — capacity binding

Verdict **READY-WITH-GAPS**: slot binding is real and enforced, and seed is not spent before a
slot exists. A bound-then-cancelled order strands its seed because nothing reverses the
consumption.

## F1 [High] Cancelling a bound plant order strands consumed seed

- **Where:** seed is consumed at binding by `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` (:1489) from `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (:1598-1620) and `src/farmbench/engine/scheduler/index.ts` (:1449-1510). Cancellation is `src/farmbench/engine/scheduler/work-orders.ts#cancelWorkOrder` (:865), called by auto-cancel at `scheduler/index.ts:2364` (stale paused) and `:2412` (overdue window) and by the agent cancel action.
- **Why:** `cancelWorkOrder` only releases machine/operator; no caller restores inventory or reverses the `seed` ledger entry, and `inputMarketSeedConsumption.workOrderIds` keeps the id. The agent pays for seed it never uses.
- **Fix:** persist the consumed lot ids/value on the order, and on cancel/fail restore them and post a keyed reversing entry (`postOnceKeyedLedgerEntry`, key `seed:plant:<orderId>`), removing the id from the consumption list. Add a create-then-cancel inventory test.
- **Evidence:** source-verified (consume sites vs. cancel sites; no reversal symbol exists in `engine/`).

## F2 [Low] Preview capacity and binding capacity can disagree

- **Where:** `src/farmbench/runner/dispatcher.ts:427-430` previews with the dispatcher's `capacityResources`, while `src/farmbench/tools/registry-work-order-activation.ts:153-156` re-derives with `capacityResourcesForState(state, capacityResources)`.
- **Why:** a caller-supplied override is merged differently in the two places, so an order can be queued although the preview showed a free slot (or vice versa).
- **Fix:** resolve once in the dispatcher and pass the same object into activation.
- **Evidence:** source-verified.

## F3 [Low] Owner slot floor is implicit

- **Where:** `registry-work-order-activation.ts:1006-1018` uses `Math.max(effectiveResources.crew, 1 + employedCount)`.
- **Why:** the owner always counts as a crew slot even when `capacityResourcesForState` derives 0; an agent reading the capacity object cannot see the floor.
- **Fix:** publish the floor in the capacity view, or encode it in `capacityResourcesForState`.

## Verified working

- **source-verified** `capacityResourcesForState` has live production callers (scheduler, herd, observation, dispatcher, activation).
- **source-verified** `phaseCapacity` bounds activation and queues rather than over-booking (activation.ts:1019-1065).
- **source-verified** seed is consumed only for `active`/`reserved` orders (registry-work-order-planting.ts:106-110,1598).
- **source-verified** `consumeSeedInventoryForPlantOrder` is once-only per work-order id (`ALREADY_CONSUMED`).
