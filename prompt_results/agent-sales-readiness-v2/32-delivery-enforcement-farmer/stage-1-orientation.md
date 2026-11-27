# Stage 1 — Orientation

The agent needs to see whether enforcement is on for this run and whether its buyer requires delivery before it calls `sell_spot`. **Not ready on orientation:** lots, prices and offers are readable, but neither `buildObservation` nor the provider hint exposes the enforcement setting or the delivery requirement, so the agent cannot discover the gate before being rejected.

## What works

- `get_inventory` (`src/farmbench/tools/registry/observe.ts:342`), `get_market_prices` (`observe.ts:746`) and `get_market_offers` (`observe.ts:1324`) expose lots, market state and channel ids; `SalesObservation.saleableLots` (`src/farmbench/engine/observe.ts:640-642`) carries graded lots with quotes. [[lat.md/events-markets#Markets and prices]]
- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:403-507`) previews ranked destinations and queue before a haul.
- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:222-242`) exposes standing, defaults and blacklist.

## What is broken or missing for an AI agent

- **F-02:** `buildObservation` (`observe.ts:1179-1249`) has no `deliveryEnforcementEnabled`, `buyerDeliveryRequirements` or `elevatorLots` field; `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has no `sell_spot`/`haul_load`/`settle_elevator` lever.
- The `sell_spot` fallback schema (`src/farmbench/tools/input-schema-fallbacks.json`) exposes `enforceDelivery` and `scheduleHaul`, but the published tool description (`markets-tool-sell-spot.ts:111-112`) does not mention them, so an agent has no textual cue that the gate exists. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Publish `deliveryEnforcementEnabled`, `buyerDeliveryRequirements` and `elevatorLots` in `buildObservation` with an enabling `sell_spot`/`schedule_delivery` chain.
2. Extend the `sell_spot` description and opportunity slice with the `enforceDelivery`, `scheduleHaul` and logistics tool sequence.

## Evidence

Source-verified: `observe.ts:342,640-642,746,1179-1249,1324`; `logistics.ts:403-507`; `market-channels.ts:222-242`; `markets-tool-sell-spot.ts:111-112`; `input-schema-fallbacks.json` (`tools.sell_spot`). Fixed-seed probe unavailable (F-08). [[lat.md/tool-catalog#Observation and memory]]
