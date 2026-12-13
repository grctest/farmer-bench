# Stage 2 - Processor path

Do `send_to_processing` (species, integer headCount/head, optional pickupDay) and `manage_livestock action=processor_delivery` share capacity and economics honestly?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action and schema | Handler | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `send_to_processing species headCount herdId pickupDay` | `markets.ts#marketsToolEntries` order 66, phase `M/A/E`, domain markets | inline | - | - | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified |
| Herd routing | optional `herdId` | `UNKNOWN_HERD`, species mismatch, `INSUFFICIENT_INVENTORY` | - | - | - | same | source-verified |
| Gate | - | `livestockSaleGate` (standstill, quarantine, withdrawal, certificate, deadstock, clinical) | - | - | - | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Capacity | - | `processorCapacityForState(state)` -> `usedToday`, `dailyCapacityHead`; `processorDeliverySlots({entries:[one], day: today, dailyCapacityHead: capacity - usedToday})`; refuses unless `slot.slotDay === requestedPickupDay` | - | `processorDeliveryUsage`, `processorSlotLedger` (read) | - | `src/farmbench/engine/livestock-processing.ts#processorCapacityForState`, `#processorDeliverySlots` | source-verified |
| Weight/grade | - | carcass weight from herd/catalog (caller `avgWeightKg` ignored); grades from persisted state | - | - | - | `markets.ts` (`meatChickenGrade`, `swineCarcassGradeForHerd`, ...) | source-verified |
| Delivery acceptance | - | `processorDeliveryAcceptance` (head, weight bounds, welfare, slot) -> `DELIVERY_REJECTED` with reasons | - | - | - | `src/farmbench/engine/livestock-processing.ts` | source-verified |
| Transport | - | `processorTransportSettlement({condition, hours, head, welfareScore})`; poor transport rejects | - | - | payout multiplier | `#processorTransportSettlement` | source-verified |
| Price | - | engine catalog/state: feedlot 62% dressing x graded carcass, pork, chicken, spent hens, lamb, else `cullQuoteForHerd`; standing multiplier; late-sale haircut `applyLateSaleDiscountCents` | - | - | - | `markets.ts`, `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` | source-verified |
| Receivable | - | `receivables` debit + `livestock_sales` credit (net book value) | - | `scheduled` `PROC-...` item | balanced via `postLedgerEntry` | `markets.ts` | source-verified |
| Settlement | Night | `settleDueProcessing` -> `settleProcessingItems`: cash debit / receivables credit, remove by id | `market-system.ts` line 553 | `scheduled` | balanced | `src/farmbench/engine/market-system.ts#settleDueProcessing` | source-verified |
| Older handler | `manage_livestock action=processor_delivery` | `registry-livestock-depth.ts#manageLivestockDepth` line ~664 uses the same `processorCapacityForState`; writes slot ledger only for same-day delivery | - | `processorSlotLedger` | receivable | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified |

## Findings

- **F1 (Medium): pickup-day capacity is checked against today's usage and never reserved.** In `send_to_processing` the capacity handed to `processorDeliverySlots` is `dailyCapacityHead - usedToday` for *today*, regardless of `requestedPickupDay`; the slot ledger is only read, never written by this handler, and the depth handler writes it only when `slot.slotDay === state.clock.day`. Two bookings for the same future pickup day can therefore exceed that day's capacity, and a full today wrongly blocks a future pickup. Fix: reserve `slot.slotDay` head through `withProcessorSlotBooking` in both handlers and pass that day's remaining capacity into `processorDeliverySlots`.
- **F2 (Medium): unbounded `pickupDay` can persist an invalid scheduled item.** `requestedPickupDay` is only checked for integer and `>= clock.day`; the scheduled item computes `dueDay: dueDay > 365 ? dueDay - 365 : dueDay` with one year of rollover. A `pickupDay` above 730 leaves `dueDay` above 365, violating the scheduled-item day bounds checked by `assertStateInvariants` at night close. Fix: normalize with `((dueOrdinal - 1) % 365) + 1` and `floor((dueOrdinal - 1)/365)` (as `buy_livestock` does) and bound `pickupDay` to the horizon.
- Correct: both handlers call the same capacity helper; caller weight/grade/price args are ignored; the receivable settles exactly once by id, including across the year boundary (absolute-day comparison).
