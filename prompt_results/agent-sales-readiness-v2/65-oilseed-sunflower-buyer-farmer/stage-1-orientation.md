# Stage 1 - Orientation

Do `buildObservation` and catalog reads expose the sunflower crop's base-price unit (lb),
its oilseed handling class, the 30 lb/bu test weight and the available buyer channels
before a sale?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `get_crop_guide
  {crop: "sunflower"}`, `get_market_channels {crop: "sunflower"}` and `get_market_prices`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/catalog/data/crops/sunflower.json` - `base_price` 25 `lb`, yield ceiling
  2,200 `lb/ac`.
- `src/farmbench/catalog/data/grain-handling.json:226-245` - sunflower
  `handling_class: oilseed`, `test_weight_lb_per_bu` 28-32.
- `src/farmbench/catalog/data/markets/markets.json` - `oil_crush` (`unit_by_crop`
  sunflower `lb`), `florist_direct` and `flower_cull` for `sunflower_flowers`.
- `src/farmbench/engine/markets.ts#marketPriceUnit` :324-336,
  `#MARKET_PRICE_UNITS` :311-315, `#DEFAULT_PRICE_PROFILES` :376-383.
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` :280.

## Verdict: works

- The catalog publishes the sunflower base price as 25c/lb and the handling profile as
  oilseed with a 28-32 lb/bu test-weight band (midpoint 30).
- `marketPriceUnit('sunflower')` resolves `lb` (the profile has no unit, so
  `MARKET_PRICE_UNITS.sunflower` supplies it; the flower ids resolve their `bunch` unit).
- The buyer channels are loaded: `oil_crush` for pounds and the florist/cull channels for
  ornamental bunches, and the channel read tool lists them.
- `get_market_prices` exposes the quote, profile and provenance.

No defect found in this stage.

Findings: none.
