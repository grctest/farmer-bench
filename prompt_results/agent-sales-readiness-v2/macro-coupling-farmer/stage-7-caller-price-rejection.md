# Stage 7 - Caller-price rejection

Is a caller-supplied macro-adjusted price rejected in favour of the engine
quote?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Order signature | `placeInputOrder(state, product, supplier, quantity, options)` - no price parameter | `src/farmbench/engine/input-market.ts:595-615` |
| Order schema | price-like keys (`priceCents`, `price_cents`, `unitPriceCents`, `costCents`, ...) declared read-only | `src/farmbench/tools/registry/inputs.ts:56-66`, `src/farmbench/tools/input-schema-fallbacks.ts:783-799` |
| Dispatcher echo | source-derived price args are echoed back as `ignoredArgs` when a handler does not use them | `src/farmbench/runner/dispatcher.ts:162-188` |
| Handle-allowed prices | only explicitly audited tools may read a price arg (`order_input` is not one) | `src/farmbench/tools/input-schema-fallbacks.ts:802-813` |
| Stock arg | `supplierStockUnits` is accepted but echoed as ignored; real stock comes from persisted state | `src/farmbench/engine/input-market.ts:681-682`, `:1019` |

## Trace

The order handler has no price input: it derives the unit price from catalog,
shock, macro, seeded supplier shock and standing multipliers. A caller that
passes `priceCents` on `order_input` gets it echoed in `ignoredArgs` by the
dispatcher (or by the handler's own echo), and the settled cost uses the engine
number. The honesty test asserts the display quote equals the settled quote.

## What works

- No caller price reaches cash. `unitPriceCents` in the result is the engine's.
- `supplierStockUnits` is honestly echoed rather than silently half-used; the
  availability authority is `extendedSystems.inputMarket.stock`.

## What is missing

- Nothing for this lens.

## Fix

None.

## Evidence class

source-verified.
