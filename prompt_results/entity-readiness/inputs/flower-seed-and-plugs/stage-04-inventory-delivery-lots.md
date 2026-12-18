# Stage 4 — Inventory, delivery and lot creation

**Result: fully functional.** Gates: **E/R/X/F/O/S/P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `mintOrderedSeedLot` creates a lot keyed by `L-<orderId>` with germination/vigor/purity/storage/harvestYear/traitLicensed/germ-test stamp; dealer seed defaults certified & tested, saved seed untested bin-run | `engine/input-market.ts#mintOrderedSeedLot` (539–593) | source-verified |
| `placeInputOrder` stamps `specialtyIdentity.approvedSkuId = product.id` for seed-category orders, so the lot carries its crop/SKU identity | `input-market.ts#placeInputOrder` (857–878) | source-verified |
| `deliverDueInputOrders` mints exactly one inventory lot per order with `productId`, `quantity`, `unit`, `valueCents`, `seedLot`, `specialtyIdentity`, and posts `inventory`/`prepaid_expenses` once | `input-market.ts#deliverDueInputOrders` (1050–1135) | source-verified |
| Duplicate delivery is refused (`input delivery inventory lot already exists`) and incomplete scheduled items throw a TypeError caught as a harness fault, not a silent mint | `input-market.ts#deliverDueInputOrders` (1071–1077) | source-verified |
| `inputOrdersInTransitCents` sums prepaid cents of scheduled `input_delivery` items; reconciles cash parked during lead | `input-market.ts#inputOrdersInTransitCents` (1142–1146) | source-verified |
| `cancelInputOrder` removes the scheduled order, refunds `amount − fee`, forfeits only the seed deposit for `isSeedProductId` products, docks supplier standing once via `input_supplier_cancelled:` marker, mints no inventory | `input-market.ts#cancelInputOrder` (396–511) | source-verified |
| Lot value is carried into planting consumption (`valueCents` → seed expense) | `tools/registry-work-order-planting.ts#postPlantingSeedExpense` (517–626), `engine/input-market.ts#consumeSeedInventoryForPlantOrder` (1489–1537) | source-verified |

## Complete trace

- **Public tool/action and schema.** `order_input` creates the scheduled order (stage 3). Cancellation is `cancel_input_order` (inputs domain) taking `orderId`; no caller-supplied refund, fee or lot id.
- **Registration and availability.** Both entries live in `inputsToolEntries`; single registration, `M/A/E` phase.
- **Handler → engine mutation.** Order → schedule + prepaid posting + named lot. Cancellation → balanced refund posting, standing delta, schedule removed, notice `INPUT_ORDER_CANCELLED`. Morning tick → `deliverDueInputOrders` converts the scheduled item into an inventory lot and posts `inventory`/`prepaid_expenses`.
- **Scheduler/Night caller.** Morning tick calls `deliverDueInputOrders`; late items get `INPUT_DELIVERY_LATE`. Night does not mint input lots.
- **Persisted state and invariants.** `state.inventory`, `state.scheduled`, `state.ledger`, `finance.cashCents`. Invariants: no duplicate lot id, balanced ledger, integer quantity/value (see `engine/state/invariants.ts#assertStateInvariants`).
- **Observation/alert.** `get_input_market` exposes `inTransit` and `seedShortageAlerts`; `buildObservation.pendingInputs` lists due deliveries; cancellation notice disclosed in `state.notices`.
- **Ledger/NAV settlement.** Prepaid up at order, inventory up + prepaid down at delivery; no expense until planting. One posting each.
- **Exact source symbols.** As in the evidence matrix.

## Note

A plug order also mints a named lot keyed `L-<PO>` with `approvedSkuId =
plug-cut_flowers` / `plug-sunflower_flowers`. The mint and identity stamping
therefore work for plugs; the downstream plant-order lot match does not
(stage 5).
