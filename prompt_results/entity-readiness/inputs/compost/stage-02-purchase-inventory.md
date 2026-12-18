# Stage 2 — Purchase and inventory (`compost`)

Result: **fully functional** (one Low application-side note, F-06). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `order_input` (`inputs`, order 51, phase `M/A/E`, hand-written closed schema via `inputActionSchema`) advertises `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id`, `deliveryDay`. |
| Reachable | pass | No domain prerequisite; catalog product `compost` and supplier `coop_standard` resolve at load. |
| Executed | pass | `placeInputOrder` enforces positive safe-integer quantity, stock caps and lead days; posts one balanced ledger entry. |
| Effective | pass | Morning `deliverDueInputOrders` mints an `acre`-unit inventory lot with integer `quantity` and book `valueCents`. |
| Observable | pass | `result.data` reports `dueDay`/`etaTick`, `requestedQuantity`/`fulfilledQuantity`, `rationingPct`; `pendingInputs` in observation lists undelivered orders. |
| Settled/durable | pass | Single prepaid-expenses/cash posting at order; inventory/prepaid posting at delivery; removal from `scheduled`. |
| Repeatable/economical | pass | `PARTIAL_FILL` is a priced, reported outcome, not a silent no-op. |

## Complete trace

- **Public tool/action + schema:** `order_input` / `order_input`, action value `order_input`.
  `product`/`item` select `compost`; `quantity` must be a positive safe integer.
- **Registration / availability:** `tools/registry/inputs.ts#inputsToolEntries` → `TOOL_REGISTRY`;
  phase `M/A/E`; provider-visible.
- **Handler:** `tools/registry/inputs.ts#inputsToolEntries` resolves catalog product and supplier,
  applies COD/variety/refuge gates (not applicable to soil_amendment), then calls `placeInputOrder`.
- **Engine mutation:** `engine/input-market.ts#placeInputOrder`: quantity guard (`isSafeInteger`, `>0`),
  supplier-category guard, `leadDays = next_morning ? 1 : weekly_slot ? 7 : 3` (compost supplier is
  `coop_standard`), stock cap and seated standing factor, one posting:
  `prepaid_expenses` debit / `cash` credit for `costCents`, plus a `scheduled` `input_delivery` item
  `{ productId:'compost', quantity: fulfillable, unit:'acre', inventoryLotId:'L-<orderId>', amountCents, dueDay }`.
- **Scheduler/Night caller:** `engine/market-system.ts#createMarketSystem` morning pass calls
  `deliverDueInputOrders`, which is a standard system (`engine/systems.ts#createMarketSystem`).
  `#deliverDueInputOrders` mints inventory lot `{ productId:'compost', unit:'acre', quantity, valueCents }`,
  posts `inventory` debit / `prepaid_expenses` credit, and removes the scheduled row.
- **Persisted state / invariants:** `state/invariants-extra.ts` checks scheduled input deliveries and
  inventory lots; `state/invariants.ts#assertStateInvariants` covers cash, ledger and inventory.
- **Observation/alert:** `observe.ts` publishes `pendingInputs` (paid-but-undelivered orders with due
  day); on short fill the tool appends an `INPUT_ETA_REVISED` notice.
- **Ledger/NAV:** cash debited once at order (prepaid), inventory asset created at delivery; NAV inventory
  bucket consumes the lot. No double debit found.
- **Exact symbols:** `tools/registry/inputs.ts#inputsToolEntries`, `engine/input-market.ts#placeInputOrder`
  (lines 596–1024), `#deliverDueInputOrders` (1050–1125), `#cancelInputOrder`; `engine/market-system.ts#987`.

## Rejection behavior

`STOCK_OUT`, `VALIDATION_ERROR`, `COD_REQUIRED`, `UNKNOWN_ID` all return unchanged state before the
posting (non-destructive). `PARTIAL_FILL` reports a short delivery. Cancellation refunds proportionally.

## Application-side note (F-06, Low)

`applySoilAmendment`'s `consumeAmendmentInventory` ignores a partial inventory fill and falls back to a
full cash charge without reporting it; this does not break `order_input`, but it is an observable
friction on the buy/apply path — see `stage-07` and [findings-and-fixes.md](findings-and-fixes.md).
