# Stage 1 — Orientation

The agent must see graded lots, moisture, grade, buyer alternatives and queue state before hauling.

## Intended behavior

`lat.md/marketing-channels#Elevator and freight`, `lat.md/crop-operations#Hauling and storage` and `lat.md/events-markets#Markets and prices` describe a visible elevator matrix: graded inventory, ranked buyers, queue and dockage previews.

## What works now (source-verified)

- Graded lots are readable through inventory tools; `get_profit_levers` and `get_market_prices`/`get_market_offers` (`src/farmbench/tools/registry/observe.ts`) expose market/offers and buyer ids/slots.
- `src/farmbench/tools/registry/logistics.ts:666` registers `settle_elevator`, and `:586` `schedule_delivery`, with rich descriptions; freight/ranking math lives in the same module.

## What is broken or missing now

- **F-07:** no rank/queue/dockage preview tool is registered; `get_market_offers` (`observe.ts:1324`) returns spot/forward price, buyers and slots but no ranked `netRevenueCents`, queue wait or dockage estimate.

## Exact fixes

1. Add a `readOnly` `get_elevator_matrix` wrapping `rankHaulDestinations` + a `buildSettlementTicket` preview, and add ranked/queue/dockage lines to `buildObservation` for a bu lot.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
