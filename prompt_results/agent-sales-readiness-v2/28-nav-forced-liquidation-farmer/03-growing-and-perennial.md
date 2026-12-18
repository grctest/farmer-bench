# Stage 3 — Growing and perennial value

**Question:** do `growingCropValueCents` and `perennialStandValueCents` enter a sale?

**Status: PARTIAL.** Both marks are real, state-derived and enter NAV. Neither has a sale outlet:
no tool sells a standing annual crop or a perennial stand, so their forced-liquidation haircut is a
policy mark, not a realized value. Harvest proceeds can also be below the growing mark.

## What the design says

- `lat.md/crop-operations.md` (Valuation and moisture): `growingCropValueCents` values growing crops
  and `perennialStandValueCents` values stands; the reported mark is unhaircut because the 0.85
  growing haircut belongs to scoring.
- `lat.md/scoring.md` (Single-authority valuation adjustments): `FORCED_LIQUIDATION_HAIRCUTS` is the
  sole growing-crop haircut authority.
- `lat.md/enterprise-economics.md` (Chains and sale paths): settlement prices a lot from engine
  state; book value is a cost basis, never a price claim above the quote.

## What the code does

- `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`: zero for failed or non-annual
  stands; prices `biologicalYieldPerAcre × acres × max(0, referencePrice − harvestCost)` where
  progress is `min(1, gdd/gddTarget)`; repeat-cut flower stands are scaled by remaining cuts.
- `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`: `min(establishmentCost,
  annualNetReturn × remainingLife × 0.5) × acres`.
- Both are consumed by `src/farmbench/engine/scoring.ts#cropAssetValues` (via
  `realism/zone-nav.ts#zoneCropValues` when zone stands exist, else the field stand) and by
  `zone-observability.ts#zoneGrowingLines`. The values land in `RawNavSums.growing/perennial` and
  then in the `growingCrops`/`perennialStands` NAV buckets.
- The only harvest/sale paths are `crop-completion-harvest.ts#applyHarvestCompletion`,
  `crop-zones.ts#harvestZone`, `markets.ts#sellSpotLot` and `market-sale-paths.ts#settledLotPriceCents`.
  There is no “sell standing crop” or “sell stand” tool in the registry (I searched the tool
  registry for standing-crop/stand sale verbs; `terminate` only clears a stand and banks cover-crop
  residue credits).

## What works

- The marks are deterministic, zone-aware and quality-scaled; a zone stand is valued on its own
  acres and quality factor, and the zone path never double-counts the field stand
  (`realism/zone-nav.ts#zoneCropValues` returns null when no zone stands exist).
- The growing mark is conservative at maturity (it subtracts a 20% harvest cost), and the haircut is
  owned by one table.
- Harvest does convert a stand into a real inventory lot, and flower/perennial fruit lots have real
  sale paths (`perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot`).

## What is broken or missing for an AI agent

1. **No realization path for the stand itself** (`F4`). At terminal, holding counts the full mark and
   forced counts 85%. There is no buyer for either a growing crop or a perennial stand, so the 0.85
   is an assumption. `removeBlock` is the only perennial capital exit, and it salvages the block's
   *structure*, not the stand's NAV.
2. **Harvest proceeds can be below the growing mark.** The growing mark uses catalog reference price
   minus 20% harvest cost; the eventual sale uses the market grade quote after seasonal discount,
   buyer terms, moisture/drying and dockage (`settledLotPriceCents`). The forced 0.85 is not tied to
   either.
3. **The flower/perennial fruit path is the exception that proves the rule.** `harvestBlock` mints a
   fruit lot at book value and `sellPerennialFruitLot` settles it 1:1 at book, which is a real
   realization path — but it applies only to bearing blocks, not to `perennialStandValueCents`.
4. **Zone quality factor is applied to marks but not to the forced table.** `zoneCropValues`
   multiplies by `gridQuality.qDayByZone`; the forced haircut is a flat 0.85 on the result, so a
   poor-quality zone gets the same liquidation discount as a sound one.

## How to fix

- Either add a liquidation outlet (a neighbour/landlord transfer, or a salvage sale that pays a
  published fraction) or mark these buckets `no_outlet` and set their forced factor to 0 with an
  explicit policy note.
- Align the growing mark with the expected harvest-and-sale net (same grade, moisture and standing
  stages the sale path uses), or label it a production estimate rather than a liquidation value.
- If zone quality already prices the mark, do not re-apply a flat liquidation factor without
  evidence.

## Evidence

- source-verified: `crop-valuation.ts#growingCropValueCents`, `#perennialStandValueCents`, `realism/zone-nav.ts#zoneCropValues`, `scoring.ts#cropAssetValues`, `#FORCED_LIQUIDATION_HAIRCUTS`, `perennial-blocks.ts#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`, `market-sale-paths.ts#settledLotPriceCents`.
- runtime-probed (seed 1): growingCrops and perennialStands are 0 in the canonical opening (no stands), so the probe cannot price them; the finding rests on the source chain.
