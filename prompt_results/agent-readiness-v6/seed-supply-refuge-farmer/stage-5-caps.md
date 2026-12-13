# Stage 5 - Caps

Verify category stock caps, positive safe-integer quantities, on-hand plus incoming inventory, and honest buffer/hoarding limits.

Verdict: **Partially functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Positive quantities | `placeInputOrder` rejects non-safe-integer or non-positive quantity before anything else (`src/farmbench/engine/input-market.ts:613-620`); `supplierOrderFill` requires non-negative amounts (`:145-160`). | source-verified |
| Category caps published | `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS` (`input-market.ts:274-286`) with seed 20,000,000, fertilizer 1,000,000, crop_protection 50,000, feed 500,000, fuel 50,000, bee_supply 10,000, bedding 100,000, soil_amendment 500, livestock 10,000, utility 1,000,000. | source-verified |
| Cap applied per order | The fillable quantity is capped by `min(cap, persistedStock)` for that one order (`:675-690`), also previewed by the quote (`market-input-quote.ts:135-150`). | source-verified |
| On-hand + incoming bounded | **Not enforced.** No code adds `state.inventory` or `state.scheduled` quantities against `INPUT_STOCK_CAPS`; the only uses of the cap are the two per-order clamps above. An agent can place repeated orders and hold unlimited stock as long as cash covers the prepaid totals. | source-verified |
| Global stock seam | `extendedSystems.inputMarket.stock` is one scalar shared by every category; each category clamps it with its own cap (`:676-684`). | source-verified |
| Honest limits | The quote publishes `capUnits`, `onHand` and `inTransit` side by side (`market-input-quote.ts:183-228`), so a reader can see holdings exceed the cap; the order path never rejects on that basis. | source-verified |

## Trace

- `order_input` quantity 50,000,000 seed units with enough cash -> `orderStock` = 20,000,000 (seed cap) -> `stocked` = 20,000,000 -> prepaid cost for 20M units -> partial fill (`PARTIAL_FILL`), then a second identical order fills 20M again.
- `get_input_market` shows `capUnits: 20000000`, `onHand` growing past it, `inTransit` growing, and no rejection.

## Defect

- **S-03 (Medium)**: caps bound a single order, not total holdings; hoarding is limited only by cash, and the supplier stock position is a single global number. The documented "caps purchasable stock per input" (`lat.md/machinery-labor.md:67`) is not what the code enforces across orders.
