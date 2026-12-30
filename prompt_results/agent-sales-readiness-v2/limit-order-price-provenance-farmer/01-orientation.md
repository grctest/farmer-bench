# Orientation

## Scope

Does an observation tool expose limit/stop-order tools and base prices with source attribution before any sale?

## Evidence

- `runtime-probed` (`--seed 1`, morning day 1): `availableToolsForState(state, 'morning')` exposes `place_limit_order`, `cancel_limit_order`, and `amend_limit_order`. No `place_stop_order` or any stop-order symbol exists anywhere under `src/` (`rg "stop.?order|place_stop" src/farmbench` returns zero).
- `runtime-probed` (`--seed 1`): `get_observation` returns `sales.saleableLots` (including `priceSourceId` when a market exists), `sales.elevator`, `sales.buyerTerms` with `enablingTool: get_market_standing`, and `sales.marketing` (advice signals with `sell_spot`, `price_hta` or `sign_marketing_contract` as the enabling tool). It does **not** mention `limit_order` until a parked order exists; the only limit-order reference is `sales.parkedOrders[].enablingTool: place_limit_order`.
- `runtime-probed` (`--seed 1`): `get_market_prices` returns the full market state, including `basePricesCents` and `priceProvenance` (`{"sourceId":"catalog:corn#provenance.economics","sourceLabel":"Catalog crop economics","confidence":"low","citation":"catalog/data/crops/corn.json#provenance.economics"}`). `get_market_offers` returns `forwardOffers` with buyer ids and delivery slots and spreads the same market provenance.
- `runtime-probed` (`--seed 1`): adding one harvested corn lot to state and calling `get_observation` shows `basePriceCentsPerUnit: 460`, `spotQuoteCentsPerUnit: 460`, `priceSourceId: "catalog:corn#provenance.economics"` and `enablingTool: "sell_spot"` on that lot.

## What works

- The order tools are exposed to the agent at the opening phase.
- Base prices are observable with a source pointer through `get_market_prices` and `get_market_offers`; the per-lot quote plus `priceSourceId` appears in `get_observation`.
- Buyer terms, delivery slots, and price-signal views carry an explicit enabling tool.

## What is broken or missing

- A zero-sale agent cannot discover the limit-order surface from `get_observation`: the observation contains only `sell_spot`-driven sale opportunities and the tool list is the only place `place_limit_order` appears. The prompt's "limit/stop" framing also has no stop-order implementation at all.
- `get_observation`'s sales slice is bounded to `SALES_SLICE_LIMIT = 4` rows and `SALES_SLICE_CHAR_BUDGET = 900` characters (`src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT`, `#boundSalesSlices`). A limit-order-ready lot beyond the trimmed set is invisible from the observation, even though `place_limit_order` can name it. In our seed-1 probe a fifth saleable lot was trimmed out.
- The advertised price attribution is only a JSON path (`catalog:corn#provenance.economics`), not a register-backed source; see [04-base-prices.md](04-base-prices.md) and [05-provenance-registers.md](05-provenance-registers.md).

## Fix

- Surface `place_limit_order` (and, if in scope, a stop variant) in `sales.opportunities`/`sales.parkedOrders` with the same enabling-tool contract as `sell_spot`; add a cap-aware "more lots" hint that points to `get_inventory`.
- Include `priceSourceLabel`, `priceSourceConfidence` and a `provenanceRegistered` boolean beside `priceSourceId` in `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) so an agent can tell a register-backed quote from a catalog pointer.
- Either add a stop-order tool and document it in `lat.md/marketing-channels.md#Resting limit orders`, or remove "stop" from the agent-facing contract so the published surface matches the implementation.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: seed 1 morning observation, tool list, market-price and market-offer reads
- Outcome: **exposed and reachable, with discovery and attribution gaps**
