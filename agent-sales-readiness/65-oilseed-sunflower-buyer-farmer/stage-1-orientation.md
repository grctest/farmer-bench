# Stage 1 — Orientation

Before selling the agent needs the sunflower base-price unit (lb), its oilseed handling class, the 30 lb/bu test weight and available buyer channels. The lot-side reads are good; the buyer-side list has no oil manufacturer.

## What works

- `catalog/data/crops/sunflower.json:59-68` publishes `yield_ceiling: 2200 lb/ac` and `base_price: 25 cents per lb, basis spot_reference`; `flags` include `pollination_dependent` and `storage_sensitive` (`:72-77`). The catalog loader exposes crop records to tools (`lat.md/catalog-domains.md:19-23`).
- `grain-handling.json:226-245` publishes the sunflower oilseed profile with `test_weight_lb_per_bu: {min:28,max:32}` and a handling note about oilseed drying; `oilseedLbPerBushel` (`crop-quality.ts:1589-1598`) derives the 30 lb/bu midpoint.
- `buildObservation` (`observe.ts:2280`) publishes `sales.saleableLots` with `cropId`, `quantity`, `unit`, `grade`, `testWeightLbPerBu`, `spotQuoteCentsPerUnit`, `spotQuoteSource` and `enablingTool` (`observe-views.ts:584-664`), so a sunflower lot's pounds and quote are visible.
- `get_market_channels` (`quotes.ts:261-309`) lists catalog channels with crop scope, premium, capacity and labour (`:299-307`); `get_market_offers` (`observe.ts:1550`) lists specialty programmes.

## What is broken or missing for an AI agent

- No oil-manufacturer channel is listed: `markets.json:4-115` has `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa` and `food_hub`; none names an oil buyer or quotes ¢/lb.
- No `sunflower_flowers` crop or ornamental product exists, so there is no separate florist row to compare against.
- `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` (`markets.ts:181-187,227-231`) quote sunflower at 2,000¢/bu, while the catalog says 25¢/lb — an agent reading the market list sees a bushel number with no unit label.
- `BUSHEL_WEIGHT_POUNDS` (`core/units.ts:28-36`) has no sunflower key, so the 30 lb/bu basis is only in the grain-handling catalog, not the canonical unit table.

## How to fix

1. Add an `oil_manufacturer` channel to `markets.json` with `crop_ids: ['sunflower']`, `unit: 'lb'`, a ¢/lb premium/provenance and a buyer contact.
2. Publish `unit` and `handlingClass` per channel in `get_market_channels` (`quotes.ts:299-307`) so the agent can distinguish lb from bu.
3. Add sunflower's 30 lb/bu basis to `BUSHEL_WEIGHT_POUNDS` (`core/units.ts:28-36`) or document `grain-handling.json` as the single authority.

## Evidence

- `catalog/data/crops/sunflower.json:59-77`; `catalog/data/grain-handling.json:226-245`; `engine/crop-quality.ts:1589-1598`; `engine/observe.ts:2280`; `engine/observe-views.ts:584-664`; `tools/registry/quotes.ts:261-309`; `catalog/data/markets/markets.json:4-115`; `core/units.ts:28-36`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('get_market_channels', { cropId: 'sunflower' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: five elevator/direct/coop rows, no oil buyer. [[lat.md/catalog-domains#Products, markets, and finance]]
