# Stage 3 - Ordering (seed purchase, refuge, deposits)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `order_input {product, quantity, variety?, refuge...}` registered once. |
| Reachable | pass | Requires cash for the deposit; supplier stock window applies. |
| Executed | pass | `src/farmbench/engine/input-market.ts#placeInputOrder` prices the order, charges `seedOrderDepositCents`, runs `seedOrderRefugeCheck`, and persists `pendingInputs` for next-morning delivery. |
| Effective | pass | Supplier shock/strike and `INPUT_STOCK_CAPS` bound fills through `supplierOrderFill`; a variety id resolves through `seedProductIdForVariety`/`varietyIdFromSeedProductId` and `varietyOrderAvailability`.
| Observable / recoverable | pass | Short fill is reported; `cancel_input_order` refunds the deposit.
| Settled / durable | pass | Deposit and balance post once; pending orders survive a tick.
| Repeatable / economical | pass | Multiple orders per season.

## Trace

- Tool: `order_input`.
- Engine: `placeInputOrder`, `seedOrderDepositCents`, `seedOrderRefugeCheck`, `supplierOrderFill`, `SUPPLIER_PRICE_SHOCK_PROBABILITY`, `SUPPLIER_STRIKE_PROBABILITY`, `INPUT_STOCK_CAPS`.
- Persisted state: `pendingInputs`.
- Observation/alert: order status.
- Ledger/NAV: deposit and COD settlement.
- Exact symbols as above.

## Notes

No defect found.
