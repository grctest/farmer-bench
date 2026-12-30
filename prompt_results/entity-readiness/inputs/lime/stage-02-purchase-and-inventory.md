# Stage 02 — Purchase and inventory

## Scope

Verify the purchase tool debits cash once, adds integer units to input
inventory, enforces lead time, and that a rejected purchase posts nothing.

## Evidence matrix

| Step | Trace | Evidence class |
|---|---|---|
| Tool | `order_input`, `src/farmbench/tools/registry/inputs.ts` order 51, domain `inputs`, phase `M/A/E`, closed schema via `inputActionSchema('order_input')` | source-verified |
| Product resolution | Handler reads `product`/`item`; looks up the catalog product and supplier; a missing product returns `UNKNOWN_ID` | source-verified |
| Quantity rule | `src/farmbench/engine/input-market.ts#placeInputOrder`: `!Number.isSafeInteger(quantity) || quantity <= 0` → `VALIDATION_ERROR` with reason "quantity must be a positive safe integer" | source-verified |
| Lead time | `placeInputOrder`: `supplier.delivery === 'next_morning' ? 1 : ...`; `coop_standard` is `next_morning`, so `dueDay = day + 1` (with year roll) | source-verified |
| Cash debit (once) | `placeInputOrder` posts `debit prepaid_expenses` / `credit cash` with `costCents`, then sets `finance.cashCents = accountBalanceCents(ledger, 'cash')`; only one `postLedgerEntry` call per accepted order | source-verified |
| Delivery into inventory | `#deliverDueInputOrders` called from `src/farmbench/engine/market-system.ts` (markets tick) on `phase === 'morning'`; posts `debit inventory` / `credit prepaid_expenses` and appends an `InventoryLotState` with `productId: 'lime'`, `unit: 't'`, `quantity: fulfillable` | source-verified |
| Rejected purchase | All refusals (`VALIDATION_ERROR`, `UNKNOWN_ID`, `STOCK_OUT`, `INSUFFICIENT_FUNDS`, `COD_REQUIRED`) return the original `state` before the ledger/scheduled mutation | source-verified |
| Partial fill | `fulfillable < quantity` returns `PARTIAL_FILL`; cash is charged only for the filled quantity | source-verified |
| Stock caps | `INPUT_STOCK_CAPS.soil_amendment = 500` sale units | source-verified |
| Inventory read | `get_inventory` (`src/farmbench/tools/registry/observe.ts`, domain `observe`, phase `*`, read-only) returns `state.inventory`; observation exposes `pendingInputs`, not the delivered lot list | source-verified |
| In-transit read | `src/farmbench/engine/input-market.ts#inputMarketObservation` exposes `inputOrdersInTransitCents` and `scheduledInputOrders` through `get_input_market` | source-verified |
| Existing tests | `tests/unit/w1-inputs-validation.test.ts` and `tests/unit/engine/enh-input-market-honesty.test.ts` cover rejected/affordable orders; not executed | committed-artifact |

## Findings relevant to this stage

- **L-06 (Medium)** — `order_input` schema advertises `product_id` and the
  boundary normalizer maps `product_id → productId`, but the handler reads only
  `product`/`item`. A caller following the common `product_id`/`productId`
  convention gets `UNKNOWN_ID` with an empty `productId`.
- **L-09 (Low)** — the closed `order_input` schema admits price keys
  (`priceCents`, etc.) that the handler silently discards without returning
  `ignoredArgs`.

## Status

- `lime` purchase: cash debited once, integer ton quantity validated, 1-day
  `next_morning` lead time, inventory lot arrives on the morning tick, rejected
  purchases leave state untouched — **functional** (`source-verified`).
- Alias friction on `product` key (L-06) is a recoverable Medium defect.
- Runtime probe: not performed.
