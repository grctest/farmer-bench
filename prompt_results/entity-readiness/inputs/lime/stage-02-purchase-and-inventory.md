# Stage 2 — Purchase and inventory (`lime`)

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `order_input` (order 51, `M/A/E`) and `cancel_input_order` (51.2) are single registrations in `tools/registry/inputs.ts`. |
| Reachable | pass | No domain prerequisite; `order_input` only needs a catalog id and cash. |
| Executed | pass | `placeInputOrder` validates quantity/supplier/cash and posts a balanced ledger entry; `deliverDueInputOrders` is called from the `markets` tick system. |
| Effective | pass | Cash debited once at order, integer tons added to inventory on the morning delivery tick, catalog price used. |
| Observable/recoverable | pass | Result reports `dueDay`, `dueYearIndex`, `etaTick`, `costCents`, `unitPriceCents`; `pendingInputs`/`get_inventory` disclose undelivered and delivered lots; cancellation refunds via a balanced posting. |
| Settled/durable | pass | `prepaid_expenses` → `inventory` hand-off is balanced; lots persist `valueCents` and NAV sums them. |
| Repeatable/economical | pass (technical) | Cancellation/refund and repeat orders are source-live; no economic claim (seed-specific) is made. |

## Evidence matrix

| Material claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Price comes from the catalog, caller price ignored | `engine/input-market.ts#placeInputOrder:662,771-813`; `tools/registry/inputs.ts:173-185` | source-verified | confirmed |
| Quantity must be a positive safe integer | `input-market.ts:617-623` | source-verified | confirmed (integer tons) |
| Lead time is enforced | `input-market.ts:655-660` (`next_morning` → 1 day); `dueDay`/`dueYearIndex` at `:881-906` | source-verified | confirmed |
| Cash debited once at order | `input-market.ts:921-933` posts `prepaid_expenses` debit / `cash` credit, then sets `finance.cashCents = accountBalanceCents(ledger,'cash')` at `:970-975` | source-verified | confirmed |
| Rejected purchase posts nothing | All early returns (`:617-849`) return the unchanged `state` before `postLedgerEntry` | source-verified | confirmed |
| Inventory arrives on delivery | `input-market.ts#deliverDueInputOrders:1050-1116` adds lot `{ productId:'lime', quantity, unit:'t', valueCents: amountCents }`, removes the scheduled item, and posts `inventory` debit / `prepaid_expenses` credit | source-verified | confirmed |
| Delivery has a live Night/morning caller | `engine/market-system.ts:48,987` calls `deliverDueInputOrders(next)`; `markets` is a slot in `tick.ts#CANONICAL_SYSTEM_ORDER` | source-verified | confirmed |
| Partial fill / stock-out are explicit | `input-market.ts#inputAvailability`, `#rationedSupplyQuantity`, codes `PARTIAL_FILL`/`STOCK_OUT` at `:695-751,977` | source-verified | confirmed |
| Cancellation is recoverable and non-minting | `input-market.ts#cancelInputOrder:396-...` refunds `amount - fee` to cash and credits `prepaid_expenses` | source-verified | confirmed |

## Complete trace

- **Public tool/action & schema:** `order_input` — `stringArgAny('product','item')`,
  `numberArg('quantity', 'qty')`, optional `deliveryDay`, `supplier`, `supplierStockUnits`;
  closed `inputActionSchema('order_input')` (`tools/registry/inputs.ts:57,155-164`).
  `apply_lime` requires delivered inventory before booking.
- **Registration / availability:** `tools/registry/inputs.ts` `order: 51`; no
  `available` predicate; phase `M/A/E`. `TOOL_REGISTRY#TOOL_BY_NAME` throws on duplicates.
- **Handler:** `inputs.ts` invoke resolves the catalog product and supplier and calls
  `engine/input-market.ts#placeInputOrder(state, product, supplier, quantity, options)`.
- **Engine mutation:** ledger posting at `input-market.ts:921-933`; `scheduled` row
  `kind:'input_delivery'` at `:907-920`; `finance.cashCents` re-derived from the ledger.
- **Scheduler/Night caller:** `engine/market-system.ts#createMarketSystem` invokes
  `#deliverDueInputOrders` at `:987`, which is guarded to `state.clock.phase === 'morning'`
  (`input-market.ts:1051`) and runs on or before the due absolute day (`:1055-1061`).
- **Persisted state & invariants:** scheduled item fields checked in
  `state/invariants-extra.ts:793-...` (`productId`, `quantity`, `unit`, `inventoryLotId`);
  lot id uniqueness is thrown on at `input-market.ts:1073-1077`.
- **Observation/alert:** `etaTick` in result (`:996-997`); `INPUT_ETA_REVISED` notice on
  short fill (`inputs.ts:440-470`); `INPUT_DELIVERY_LATE` notice (`:1117-1129`);
  `tools.md` "pendingInputs lists paid-but-undelivered input orders".
- **Ledger/NAV settlement:** order `prepaid_expenses`/`cash`; delivery `inventory`/
  `prepaid_expenses`; `scoring.ts#collectRawSums` sums `lot.valueCents` and
  `prepaid_expenses` once each, so no double count across the hand-off.
- **Evidence class:** source-verified. Committed-artifact schemas exist for `order_input`,
  but no runtime purchase was re-probed.

## Notes / open items

- No open lime-specific purchase defect found. L-3 (unit `t`) is carried from Stage 1;
  it does not affect this stage's balanced posting or integer delivery.
