# Stage 2 — Purchase and inventory

## Scope

Verify the purchase tool debits cash once, adds integer units to input inventory, enforces lead time, and that a rejected purchase posts nothing.

## Verdict

**Fully functional.** `order_input` → `placeInputOrder` validates integer quantity, prices from the catalog, debits cash exactly once into `prepaid_expenses`, schedules a next-morning delivery, and only on the Morning tick moves value from `prepaid_expenses` to an inventory lot. Every rejection returns before any ledger posting.

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `order_input` is a single registry entry, phase M/A/E, closed schema | `src/farmbench/tools/registry/inputs.ts:158`; `inputActionSchema` | source-verified | Pass |
| Reachable | Available without prerequisite; reads catalog from context | `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`); `order_input` handler | source-verified | Pass |
| Executed | Quantity must be a positive safe integer | `placeInputOrder` (`src/farmbench/engine/input-market.ts:595`) `Number.isSafeInteger(quantity)` guard | source-verified | Pass |
| Executed | Cash debits once at order time (posting to `prepaid_expenses` vs `cash`) | `placeInputOrder` ledger posting (~line 930) | source-verified | Pass |
| Executed | Lead time: supplier `delivery` → `next_morning`=1, `weekly_slot`=7, else 3 days | `placeInputOrder` `leadDays` | source-verified | Pass |
| Executed | Delivery adds the inventory lot on the Morning tick only | `deliverDueInputOrders` (`input-market.ts:1049`, called from `src/farmbench/engine/market-system.ts:1008`) | source-verified | Pass |
| Executed | Delivery posts inventory vs prepaid expense; removes the scheduled item | `deliverDueInputOrders` (`postLedgerEntry` ~line 1076) | source-verified | Pass |
| Effective | Purchase quote is state-derived, not caller-set | `placeInputOrder`; `macroAdjustedUnitPriceCents`; `supplierStandingPriceMultiplier` | source-verified | Pass |
| Effective | `supplierStockUnits` is echoed as `ignoredArgs`, never trusted | `placeInputOrder` `ignoredArgs`; `order_input` | source-verified | Pass |
| Observable | Result reports `dueDay`, `dueYearIndex`, `etaTick`, `costCents`, `unitPriceCents` | `order_input` result data | source-verified | Pass |
| Settled | Rejected order posts nothing (INSUFFICIENT_FUNDS/STOCK_OUT/VALIDATION_ERROR return pre-ledger) | `placeInputOrder` returns before `postLedgerEntry` | source-verified | Pass |
| Repeatable | Duplicate delivery guarded by lot-id existence check | `deliverDueInputOrders` (`throw` on existing `inventoryLotId`) | source-verified | Pass |

## Trace

- **Order.** `order_input` resolves `product`/`item` from `context.catalog.products.products`, so a caller cannot name an unknown SKU (`UNKNOWN_ID`). It reads `quantity`/`qty` and passes it to `placeInputOrder`.
- **Validation.** `placeInputOrder` rejects `!Number.isSafeInteger(quantity) || quantity <= 0`, supplier category mismatch, unsafe gross cost, and `cashCents < costCents` (`INSUFFICIENT_FUNDS`, mapped to `INSUFFICIENT_CASH` at the boundary) — all before any ledger entry.
- **Cash.** One ledger posting debits `prepaid_expenses` and credits `cash` by `costCents`; `finance.cashCents` is refreshed from the ledger.
- **Lead time.** `dueDay`/`dueYearIndex` are computed from the supplier's `delivery` class (or an explicit `deliveryDay`), and the tool returns `etaTick = dueYearIndex * 1460 + (dueDay-1)*4`.
- **Delivery.** `deliverDueInputOrders` runs in the Morning phase via `market-system.ts`. It posts `inventory` debit vs `prepaid_expenses` credit, appends an `InventoryLotState` with integer `quantity`, `unit`, `valueCents`, and removes the `scheduled` item. A late delivery emits `INPUT_DELIVERY_LATE`.
- **No free input.** A spray cannot run before delivery because `createSprayWorkOrder` filters `state.inventory` for `productId` and `unit === 'L'`; before delivery the lot does not exist.

## Findings touching this stage

None. F-CP4 (Medium) concerns the *spray* handler's response when inventory is short, not the purchase path.

