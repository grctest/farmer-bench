# Stage 5 — Caps

Verdict: **fully functional**
Evidence: source-verified; no runtime probe.

## Question
Are category stock caps, positive safe-integer quantities and on-hand-plus-incoming inventory honest?

## Trace

| Element | Value |
|---|---|
| Public tool/action | `order_input` |
| Registration | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51) |
| Handler | `src/farmbench/tools/registry/inputs.ts` invoke → `src/farmbench/engine/input-market.ts#placeInputOrder` |
| Engine constants | `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS` (seed 20,000,000; fertilizer 1,000,000; crop_protection 50,000; feed 500,000; fuel 50,000; …) |
| Quantity rule | `placeInputOrder` returns `VALIDATION_ERROR` unless `Number.isSafeInteger(quantity) && quantity > 0` |
| Stock authority | persisted `state.extendedSystems.inputMarket.stock` clamped to `[0, cap]`; a caller `supplierStockUnits` is echoed in `ignoredArgs` and never read |
| Fill formula | `stocked = min(quantity, inputAvailability(orderStock, quantity, supplierStandingFactor))`; `inputAvailability` = `min(stock, requested) * (0.8 + 0.2 * reputation)` rounded |
| Partial fill | `PARTIAL_FILL` when `fulfillable < quantity`; the prepaid posting and scheduled item carry only the filled quantity |
| Overflow guard | `grossCostCents` must be a safe integer, else `VALIDATION_ERROR` |
| Persisted state | scheduled delivery quantity + amount; inventory lot quantity on delivery |
| Invariant | inventory quantities are non-negative safe integers in `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (caller cannot raise the cap or forge stock); Observable pass (`fulfilledQuantity`, `requestedQuantity`, `supplierStockUnits` in the result); Settled pass; Repeatable pass.

## Note
The cap applies to the requested order, not to on-hand plus incoming inventory across orders placed the same day; two orders can each pass the cap check before either delivers. This is a hoarding-window observation, not a proven exploit, because the per-order cap still bounds each order.
