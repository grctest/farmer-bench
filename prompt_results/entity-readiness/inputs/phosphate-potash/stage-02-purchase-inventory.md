# Stage 2 — Purchase and inventory

## Scope

Verify the purchase tool debits cash once, adds integer units to input inventory, enforces lead time, and that a rejected purchase posts nothing.

## Evidence matrix

| Gate | Public surface / schema | Registration & predicate | Handler | Engine mutation / state | Scheduler / Night | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `order_input` (`M/A/E`, closed schema adds `quantity`/`qty`, `product`/`product_id`, `supplier`, `deliveryDay`); `cancel_input_order` (order 51.2) | `inputsToolEntries` order 51; admitted | `order_input` handler → `placeInputOrder` | — | — | `get_input_market` quote; `get_inventory` | — | `source-verified` |
| Reachable | `order_input` in `M/A/E`, no domain prerequisite, provider-visible; `supplier` defaults to product's `coop_standard` | `availableToolsForState` admits both | `product` lookup from run catalog; `supplier` from catalog policies | — | — | — | Cash gate uses persisted `finance.cashCents` | `source-verified` |
| Executed | `quantity` must be a positive safe integer; `provisionalGross = base_price.amount_cents * quantity` must be a positive safe integer | Supplier must offer `fertilizer` category | `placeInputOrder` computes `leadDays` (1 for `next_morning`), stock cap (`INPUT_STOCK_CAPS.fertilizer = 1_000_000`), shock rationing, strike, macro and supplier pricing, bulk discount, and `fulfillable` | Posts balanced ledger: debit `prepaid_expenses`, credit `cash`; appends scheduled `kind: 'input_delivery'` with `dueYearIndex`, `dueDay`, `quantity`, `unit`, `inventoryLotId`, `amountCents` | `runTick` → `markets` system → `deliverDueInputOrders` on the morning phase (due on or before today) | — | Cash decreases by `costCents` exactly once; prepaid carries the in-transit value (`inputOrdersInTransitCents`) | `source-verified` |
| Effective delivery | — | `deliverDueInputOrders` throws on incomplete schedule item or duplicate lot id | `deliverDueInputOrders` creates the inventory lot (`id`, `productId`, `quantity`, `unit`, `valueCents`), removes the scheduled item | Adds integer `quantity` to `state.inventory` in the product's `unit`; posts debit `inventory`, credit `prepaid_expenses`; emits `INPUT_DELIVERY_LATE` notice for a missed morning | `market-system.ts` calls `deliverDueInputOrders` in the morning pass (`src/farmbench/engine/market-system.ts`, around line 1008) | `get_inventory` shows the lot; observation `pendingInputs` shows in-transit order (top-level array) | Inventory value equals cost paid; NAV is neutral across prepaid → inventory | `source-verified` |
| Rejection safety | `VALIDATION_ERROR` for non-integer/zero quantity, unknown product/supplier, unavailable stock; `STOCK_OUT`; `PARTIAL_FILL`; `INSUFFICIENT_FUNDS`; `COD_REQUIRED` | Cash check happens before any post | Every rejection returns `state` unchanged; `placeInputOrder` performs the cash check, then order-id creation, then ledger post | No scheduled item and no ledger entry on reject | — | Rejection data includes required/available cash or quantities | No settlement on reject | `source-verified` |
| Cancellation / recovery | `cancel_input_order` | `UNKNOWN_ORDER` if no matching `input_delivery` | `cancelInputOrder` refunds `amountCents - seedFee` (fertilizer seed fee 0), posts cash debit/prepaid credit, files cancellation | Removes the schedule item, updates supplier standing (docked) | — | Notice recorded | Refund posts once | `source-verified` |

## Source trace

- `src/farmbench/tools/registry/inputs.ts` (`order_input`, order 51) looks up the product and supplier from `context.catalog`, rejects unknown ids, and calls `placeInputOrder`.
- `src/farmbench/engine/input-market.ts#placeInputOrder`:
  - validates `quantity` is a positive safe integer (rejects at lines 616–622);
  - applies supplier delivery lead time (`next_morning` → 1 day);
  - computes state price from catalog base, supply shocks, macro coupling, supplier standing, and bulk discount;
  - returns `INSUFFICIENT_FUNDS` before posting when cash is short;
  - posts `prepaid_expenses` debit / `cash` credit exactly once;
  - appends `scheduled` `input_delivery` with `dueDay`/`dueYearIndex` and `etaTick`;
  - returns `OK` or `PARTIAL_FILL`.
- `src/farmbench/engine/input-market.ts#deliverDueInputOrders` runs only on the morning phase and catches up orders due on or before today; it books `inventory` / `prepaid_expenses` and creates the lot.
- `src/farmbench/engine/input-market.ts#cancelInputOrder` provides the pre-delivery refund path.

## Stage verdict

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **Functional** (purchase, integer units, lead time, single cash debit, non-destructive rejection). The only delivery-side gap is PK-01: the lot is never stamped with an expiry day, so expiry cannot occur through normal purchase.

