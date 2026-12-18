# Stage 2 - Acquisition (seed, fertilizer, lime, crop protection)

**Verdict: Fully functional.**

Orders are catalog-priced, cash-gated, delivered on a dated schedule and
cancellable with a published seed restocking fee. Planting cannot silently
consume undelivered seed: a shortage is refused at booking with `order_input`
as the recovery action, and seed leaves inventory only when a queued planting
order first binds.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `order_input` (order 51, domain `inputs`, phase `M/A/E`), `cancel_input_order` and `get_input_market` (order 74, phase `'*'`) are each registered once | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/tools/registry/markets.ts` line ~2023 | source-verified |
| The order is priced from the catalog through shock/macro/standing/bulk layers; no caller price is trusted | `src/farmbench/engine/input-market.ts#placeInputOrder`, `#macroAdjustedUnitPriceCents` | source-verified |
| Cash is debited to `prepaid_expenses` at order time and the inventory lot clears prepaid on delivery | `src/farmbench/engine/input-market.ts#placeInputOrder` (ledger lines ~921-933), `#deliverDueInputOrders` (~1057-1130) | source-verified |
| Delivery is a scheduled `input_delivery` item with a due day/year and an inventory lot id; a forward `deliveryDay` is supported | `src/farmbench/engine/input-market.ts` lines ~655-657, ~895-920 | source-verified |
| A missed morning delivery is caught up with an `INPUT_DELIVERY_LATE` notice instead of being stranded | `src/farmbench/engine/input-market.ts` line ~1126 | source-verified |
| A delivery whose lot id already exists throws rather than silently duplicating inventory | `src/farmbench/engine/input-market.ts` lines ~1073-1076 | source-verified |
| Seed orders take a deposit share and pass a refuge check at order time | `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `#seedOrderRefugeCheck` | source-verified |
| Cancelling refunds prepaid less the seed restocking fee and removes the schedule item | `src/farmbench/engine/input-market.ts#cancelInputOrder` (lines ~393-498) | source-verified |
| Pending deliveries appear in the observation as `pendingInputs` and in-transit prepaid cents is reported | `src/farmbench/engine/observe.ts` (`pendingInputs`); `src/farmbench/engine/input-market.ts#inputOrdersInTransitCents` | source-verified |
| Planting is refused when seed inventory is short and points at `order_input` | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`; `src/farmbench/tools/registry-work-order-planting.ts` line ~1615 | source-verified |
| Seed is consumed only after the order holds a real machine/operator slot; a QUEUED order keeps its seed until the scheduler binds it | `src/farmbench/tools/registry-work-order-planting.ts` lines ~1661-1682; `src/farmbench/engine/scheduler/index.ts` lines ~1443-1505 (`seedSettled` stamp) | source-verified |
| Seed-lot identity (germination, vigor, purity, storage, age) rides the ordered lot into the stand | `src/farmbench/engine/input-market.ts#mintOrderedSeedLot`; `src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor` | source-verified |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `order_input` (product/quantity/supplier/deliveryDay/variety/seed options), `cancel_input_order` (`orderId`), `get_input_market` (read filters, echoed when unapplied) |
| Registration / availability predicate | One entry each; no crops-only farm-domain prerequisite; `order_input` is `M/A/E`, `get_input_market` is `'*'` |
| Handler | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` validates product/supplier against the catalog and delegates to `placeInputOrder` |
| Engine mutation | Appends a `ScheduledItemState` (`kind: input_delivery`, `inventoryLotId`, `dueDay`, `dueYearIndex`), posts prepaid/cash, decrements cash |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts` calls `deliverDueInputOrders` on the morning tick; the scheduler consumes seed when a queued planting order binds |
| Persisted state / invariants | `state.scheduled` (unique ids), prepaid balance, inventory lot; delivery shape validated by the extra invariants |
| Observation / alert | `pendingInputs`, in-transit prepaid cents, `SEED_INVENTORY_SHORTAGE`, `INPUT_DELIVERY_LATE`, `INPUT_ETA_REVISED` |
| Ledger / NAV settlement | Prepaid is an asset, inventory is an asset; the transfer leaves NAV unchanged and only consumption reduces it |
| Exact source symbol | `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`, `#cancelInputOrder`, `#requireSeedInventoryForPlantOrder`, `#consumeSeedInventoryForPlantOrder` |
| Evidence class | source-verified |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | `order_input`, `cancel_input_order`, `get_input_market` each registered once. |
| Reachable | Pass | `M/A/E` (or `'*'`), no domain prerequisite; cash is the only gate and the opening has $100,000. |
| Executed | Pass | Handler validates against the catalog and calls `placeInputOrder`; delivery runs on the morning market tick. |
| Effective | Pass | Catalog-priced units, dated delivery, real prepaid/inventory postings; planting cannot consume undelivered seed. |
| Observable and recoverable | Pass | `pendingInputs`, ETA, `INPUT_DELIVERY_LATE`, `INPUT_ETA_REVISED`, `SEED_INVENTORY_SHORTAGE`, `order_input` recovery hint; cancel refunds. |
| Settled and durable | Pass | Prepaid -> inventory asset transfer; unique scheduled ids and lot ids; no NAV change until consumption. |
| Repeatable and economical | Pass | Deterministic supplier draws; deposit/restocking fee makes cancellation priced rather than free. |

## Stage findings

None. The stage feeds [COF-03](findings-and-fixes.md#cof-03) (zoned planting
settlement) and [COF-06](findings-and-fixes.md#cof-06) (the driver's malformed
split field), both of which are settlement/tooling issues rather than
acquisition issues.
