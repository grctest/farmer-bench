# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/catalog/data/crops/sunflower.json`, `src/farmbench/catalog/data/grain-handling.json` (sunflower profile), `src/farmbench/engine/markets.ts#marketPriceUnit` (308), `#marketPrice` (645), `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`.

## What works

Catalog reads expose the sunflower crop (base price, unit `lb`, GDD, season), the oilseed handling class with a 28-32 lb/bu test-weight band, and the market channels that accept it. `marketPriceUnit` resolves `sunflower` to its pound quote while the two flower ids resolve to `bunch`, so an agent can see the unit split before selling. The crop test-weight band is published through `publishedTestWeightBandForCrop`.

## What is broken

Nothing at orientation; the unit basis is explicit.

## Fix

None.
