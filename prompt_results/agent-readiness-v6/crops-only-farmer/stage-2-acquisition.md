# Stage 2 - Acquisition

Question: can the agent order seed/fertilizer/lime/crop protection at catalog prices, see supplier shocks, bulk rules, deposits and pending inputs, with delivery dates and units, and never plant undelivered seed?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Order input | `order_input` | catalog product, supplier policy, quantity | `src/farmbench/tools/registry/inputs.ts:158-260` | source-verified |
| Variety ordering | `order_input variety` | seed only, crop match, availability/premium | `inputs.ts:190-260` | source-verified |
| Delivery | order result | `dueDay`, `dueYearIndex`, `etaTick`; arrives on morning tick | `inputs.ts:160-170` | source-verified |
| Input market read | `get_input_market` | markets registry | `src/farmbench/tools/registry/markets.ts:1995` | source-verified (registration) |
| Pending inputs | `get_observation.pendingInputs` | scheduled input deliveries | `src/farmbench/engine/observe.ts:301`, `:2457`, `:3787`; `observe-views.ts:3943` | source-verified |
| Seed inventory | planting consumes lots | seed lot resolution | `src/farmbench/engine/crop-completion.ts` (seed establishment) | source-verified (symbol) |
| Supplier shocks | catalog/market | input supplier policy and price index | `inputs.ts:170-190` | source-verified (read) |

## What works

- `order_input` resolves the product and supplier from the catalog, applies variety premiums/discounts for seed, and schedules delivery for the next morning with an explicit due day and ETA, so an agent can plan around delivery.
- Pending deliveries are visible in the observation (`pendingInputs`), and undelivered seed is not inventory, so a planting order cannot consume it - the agent must wait for the delivery tick.
- Caller quantity is validated and the order is priced from the catalog, not from a caller price.

## What is broken or missing

- Bulk rules, deposits and supplier-shock pricing were not traced; `get_input_market` is registered but its shock fields were not opened.
- The cash check happens at order time; a cancelled or late delivery (not modeled here) would leave the agent without seed but with cash spent - the delivery path was not audited.
- Variety availability (`STOCK_OUT`) is day-windowed; the window constants were read only at the call site.

## Verdict for this stage

Partially verified: ordering, delivery scheduling and pending visibility are real; bulk/deposit/shock behavior is unverified.

## Fixes

- Add a `pendingInputs` row per order with product, quantity, unit, due day and ETA in `get_field_status`, and test that planting before delivery returns a specific code rather than silently failing.

## Regression scenarios

- Positive: order 100 bu of seed corn, see it pending, and plant only after the delivery tick consumes the lot.
- Negative: a caller-supplied price cannot change the purchase cost; ordering an unavailable variety returns `STOCK_OUT`.
