# Stage 1 — Orientation

Intent: observation and catalog reads must expose the sunflower base-price unit (lb), oilseed handling class, 30 lb/bu test weight and available buyer channels (`lat.md/catalog-domains#Products, markets, and finance`, `lat.md/core-primitives#Units`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable — injected `EIO` aborted each attempt before dispatch. Source-verified and direct catalog reads below.

**Source symbols inspected:** `buildObservation` (`engine/observe.ts:2280`; callers `tools/registry/observe.ts:310`, `runner/play.ts:67`), `marketPriceUnit` (`engine/markets.ts:228-240`), `oilseedLbPerBushel` (`engine/crop-quality.ts:1726-1735`), `isOilseedWeightLot` (`:1738-1743`), catalog `sunflower.json`, `sunflower_flowers.json`, `markets.json`, `grain-handling.json`.

- `sunflower.json` publishes `base_price: 25c/lb`, `yield_ceiling: 2200 lb/ac`, flags `row_crop`, `pollination_dependent`, `storage_sensitive`; `grain-handling.json` publishes class `oilseed` and test weight 28–32 lb/bu (midpoint 30 via `oilseedLbPerBushel`).
- `MARKET_PRICE_UNITS` maps only `cut_flowers`/`sunflower_flowers` to `bunch` (`markets.ts:216-219`); sunflower has no override, so `marketPriceUnit('sunflower')` returns the default `bu` (`:228-240`). This mismatch is the root of F-01.
- `catalog/data/markets/markets.json` exposes `oil_crush` (lb, oil manufacturer) plus `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub` for sunflower.
- Observation exposes market prices/profiles (`tools/registry/observe.ts:839`) but not the per-channel unit conversion basis; an agent must infer it from the catalog.

**Verdict:** `works` for catalog disclosure; the two price units (catalog lb vs market bu) are both visible but not reconciled (F-01).

**Findings:** F-01, F-05.
