# Stage 2 — Purchase and inventory

Verify the purchase tool debits cash once, adds integer units to input inventory, enforces any lead time, and that a rejected purchase posts nothing.

## Complete trace

| Element | Exact source |
|---|---|
| Public tool | `order_input` — `src/farmbench/tools/registry/inputs.ts:158`, phase `M/A/E`, domain `inputs`, schema built by `inputActionSchema('order_input')` (`#schemaWithExtraArgs`, closed object with read-only ignored price keys) |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` (line 1092): no `available` predicate, no `prerequisite`; admitted in morning/afternoon/evening |
| Handler | `inputs.ts:168` → `placeInputOrder(state, orderedProduct, supplier, quantity, options)` |
| Quantity / unit validation | `src/farmbench/engine/input-market.ts#placeInputOrder` line 616: `Number.isSafeInteger(quantity) && quantity > 0`; `product.base_price.unit` is carried into the scheduled item and lot (`unit`) |
| Supplier + lead time | `placeInputOrder` lines 623–659: supplier offers category; `leadDays = 1` for `next_morning`, `7` for `weekly_slot`, `3` otherwise; `dueDay`/`dueYearIndex` rolled forward |
| Cash debit | `placeInputOrder` lines 929–939: `postLedgerEntry` `debit prepaid_expenses / credit cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` |
| Insufficient funds | `placeInputOrder` line 844: returns `INSUFFICIENT_FUNDS` with `{ requiredCents, availableCents }` before any posting |
| Scheduled delivery | `placeInputOrder` lines 893–905: `ScheduledItemState { kind: 'input_delivery', dueDay, dueYearIndex, productId, quantity, unit, inventoryLotId, amountCents }` appended to `state.scheduled` |
| Delivery mutation | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` line 1049 (called from `src/farmbench/engine/market-system.ts:1008` on the morning phase): creates `InventoryLotState { id, productId, quantity, unit, valueCents, ... }`, posts `debit inventory / credit prepaid_expenses`, removes the scheduled item |
| Idempotency / one-time | lot id is `L-PO-######`; delivery throws if the lot id already exists; scheduled item filtered out after delivery |
| Rejection non-destructiveness | every early return in `placeInputOrder` returns the original `state` (unchanged); the dispatcher commits only the returned state |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| Cash is debited once per order | `placeInputOrder` | `src/farmbench/engine/input-market.ts:929` | source-verified | PASS |
| Integer units enter inventory on delivery | `deliverDueInputOrders` | `src/farmbench/engine/input-market.ts:1086–1102` | source-verified | PASS |
| Lead time is enforced | `placeInputOrder` | `src/farmbench/engine/input-market.ts:654–659`, `:876–891` | source-verified | PASS |
| Delivery runs on the morning tick | `createMarketSystem` | `src/farmbench/engine/market-system.ts:1008` | source-verified | PASS |
| Rejected purchase posts nothing | `placeInputOrder` early returns | `src/farmbench/engine/input-market.ts:616–648`, `:844–853` | source-verified | PASS |
| Prepaid → inventory appears on the balance sheet | `inputOrdersInTransitCents`, NAV prepaid bucket | `src/farmbench/engine/input-market.ts:1107`, `src/farmbench/engine/scoring.ts:912` | source-verified | PASS |
| A supplier stock cap / rationing yields a partial fill, not a mint | `placeInputOrder` (`fulfillable`, `PARTIAL_FILL`) | `src/farmbench/engine/input-market.ts:739`, `:1035` | source-verified | PASS |
| A caller cannot set the unit price | `READ_ONLY_IGNORED_ARG_KEYS` | `src/farmbench/tools/input-schema-fallbacks.ts:953` | source-verified | PASS |

## Gate verdict

**Fully functional (source-verified).** Order → prepaid → morning delivery → inventory lot is a single cash debit with an integer quantity and a catalog unit; all rejections return the pre-call state.
