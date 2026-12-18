# Stage 1 — Orientation

Question: do `buildObservation` and catalog reads expose the sunflower crop's base-price
unit (lb), its oilseed handling class, the 30 lb/bu test weight and the available buyer
channels before a sale?

## What works

- The catalog record is explicit: `base_price` 25 cents per `lb`, yield ceiling
  2,200 lb/ac (`src/farmbench/catalog/data/crops/sunflower.json`).
- The handling profile is oilseed with a test-weight band of 28–32 lb/bu
  (`src/farmbench/catalog/data/grain-handling.json:226-234`).
- The quote unit is published: `MARKET_PRICE_UNITS.sunflower = 'lb'`
  (`src/farmbench/engine/markets.ts:309-310`), resolved by `marketPriceUnit`
  (`:315-330`) which reads a profile's explicit unit first.
- Buyer channels are catalog data (`src/farmbench/catalog/data/markets/markets.json`):
  `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub` and
  `oil_crush` list `sunflower`; `florist_direct` and `flower_cull` list only
  `sunflower_flowers`.

## What is broken for an AI agent

- **The sales decision slice is pruned to nothing before the agent sees it.**
  `SALES_SLICE_CHAR_BUDGET = 900` (`src/farmbench/engine/observe-views-slices.ts:48`) and
  `boundSalesSlices` deletes whole slices in prune order (`:51-69`, `:85-92`);
  `saleableLots` is seventh and a single lot row already carries product, unit, quantity,
  grade, quote, standing and enabling tool. The agent cannot see the lb quote or the oil
  buyer before selling; it must rediscover them through tools.
- The test weight is only visible indirectly (through storage/capacity math), not as an
  orientation field.

## Fix

- Guarantee a minimum for `saleableLots` in the prune order, or split the projection into
  per-domain budgets.
- Surface `testWeightLbPerBu` next to the sunflower price row when the unit is lb.

Symbols inspected: `markets.ts#MARKET_PRICE_UNITS`, `#marketPriceUnit`; `observe-views-slices.ts`;
`catalog/data/crops/sunflower.json`; `catalog/data/grain-handling.json`;
`catalog/data/markets/markets.json`.
