# Stage 2 — Ordering

## Stage verdict: Partially functional

`order_input` and `cancel_input_order` enforce quantity, supplier category, refuge attestation bounds, deposits and refunds; caller-supplied supplier stock is the residual defect.

## Scope

Trace product/item and quantity aliases, supplier/variety selection, delivery timing, full prepaid total, seed deposit/restocking share, partial fills and refunds.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input` inputs, `cancel_input_order` inputs, `relicense_seed` inputs (inputs.ts:33, 366, 389) | source-verified |
| Provider schema/fallback/aliases | `product`/`product_id`, `quantity`/`qty`, `deliveryDay`/`delivery_day`/`deliverDay`, `supplier`, `variety`, `refugeAcres`, `refugeTotalAcres`, `supplierStock` in fallback keys | source-verified |
| Dispatcher validation | snake_case aliases normalized; `validateToolArgs` applies fallback schema | source-verified |
| Handler | validates refuge bounds (inputs.ts:176-200), COD gate, seed-lot options, calls `placeInputOrder` (inputs.ts:269-290) | source-verified |
| Engine mutation | `placeInputOrder` validates quantity and category, applies refuge gate, caps stock at `INPUT_STOCK_CAPS`, rolls strike/shock/rationing, computes catalog-derived unit price, posts prepaid ledger and schedules delivery (input-market.ts:487-880) | source-verified |
| Deposit/refund | `seedOrderDepositCents` = 10% (input-market.ts:279-289); `cancelInputOrder` refunds prepaid less deposit for seed (input-market.ts:320-360) | source-verified |
| Scheduler/Night caller | `deliverDueInputOrders` mints lots at `INPUT_STOCK_CAPS`-capped fill (input-market.ts:906) | source-verified |
| Persisted state/invariants | scheduled `input_delivery` items, inventory lots with seed-lot identity, checked by invariants | source-verified |
| Observation | `inputMarketObservation` lists paid-but-undelivered orders with due day | source-verified |
| Ledger/NAV/scoring | prepaid cash debit, inventory value on delivery | source-verified |

## Positive path

Order seed with `quantity:1000`, `deliveryDay`, `savedSeed:false`, compliant refuge; cash is debited the prepaid total, a delivery is scheduled, and `deliverDueInputOrders` mints a graded seed lot.

## Negative/guard path

Invalid quantity, unsupported supplier category, non-compliant refuge, strike or rationed stock-out return specific codes with no charge; cancellation refunds the non-deposit share.

## Findings

- **SS-04 (Medium):** inputs.ts:278-281 passes caller `supplierStockUnits`/`supplierStock` into `placeInputOrder`, where `Math.min(cap, Math.max(0, floor(...)))` lets the caller deflate its own fill; honest stock is not authoritative. Fix: drop the caller key in `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` and derive stock from catalog cap/state only (input-market.ts#placeInputOrder line 568).

Source label: source-verified throughout. No runtime probe was run.
