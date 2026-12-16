# Stage 3 — Growing and perennial value

Question: check `growingCropValueCents` and `perennialStandValueCents`; are they realized on sale?

## What works

- **source-verified** `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:42`) marks an
  annual stand from biological yield × acres × net price, scaled by GDD progress, with a repeat-cut
  flower multiplier. `perennialStandValueCents` (`:70`) caps a discounted remaining-life return at
  establishment cost.
- **source-verified** Both enter NAV via `pricers.cropValues` → `collectRawSums.growing/perennial`
  (`scoring.ts:796-797`, `:1470-1490`) and receive the 0.85 forced haircut
  (`FORCED_LIQUIDATION_HAIRCUTS.growing/perennial`, `scoring.ts:1052-1080`).
- **source-verified** A failed stand is worth 0 (`crop-valuation.ts:44`).

## What is broken

- **source-verified** Neither mark is ever realized by a sale: there is no tool that sells a standing
  annual crop, and the perennial stand value is distinct from the fruit/forage lots that
  `disposePerennialFruitLot` can sell (`src/farmbench/engine/perennial-blocks.ts`). The forced
  haircut is therefore a valuation policy, not an observed liquidation price.
- **source-verified** The estimate is called "provisional" and uses `PROVISIONAL_HARVEST_COST_RATE`
  0.2; it is not calibrated against any buyer quote.

Fix: either add a standby-crop/stand-transfer outlet that prices these marks, or label them
explicitly as non-realizable book marks in the NAV breakdown so the forced basis is not mistaken for
proceeds.
