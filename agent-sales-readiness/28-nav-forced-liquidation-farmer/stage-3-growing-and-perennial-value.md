# Stage 3 — Growing and perennial value

The two crop-valuation helpers are live and feed NAV, so they are not dead code. They are, however, book estimates: a standing crop is realized only by finishing the crop, harvesting into a graded inventory lot and then selling that lot through `sell_spot`; there is no direct sale of a growing or perennial stand, and the book value is not reconciled to the lot or cash it becomes. For an agent comparing book to realized value, the chain exists but the numbers need not agree.

## What works

- `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:34-54`) has live callers in `scoring.ts#cropAssetValues` (`scoring.ts:729-737`), `realism/zone-nav.ts:54` and `engine/zone-observability.ts:173-198`. It returns 0 for a `failed` stand, scales by GDD progress and uses a net price (reference price less harvest cost). [[lat.md/scoring#NAV and outcomes]]
- `perennialStandValueCents` (`crop-valuation.ts:57-85`) is called from `scoring.ts:729-734` and `realism/zone-nav.ts:48`; it values an established stand from remaining life, expected cuts, net price and cumulative quality, capped at establishment cost per acre.
- Realization is reachable end-to-end: harvest settles into a graded lot via `harvestToInventory` with `valueCentsPerUnit = crop.base_price × settledValueFactor` (`engine/crop-completion.ts:1067-1104`); the lot is sold by `sell_spot` (`tools/registry/markets.ts:160-194,515-543`) or `settle_elevator` (`tools/registry/logistics.ts:858`), and `sellSpotLot` posts cash/receivables and reduces the lot (`engine/markets.ts:376-502`). [[lat.md/events-markets#Markets and prices]]
- `sell_forage` (`tools/registry/markets.ts:945-1024`) gives a real cash outlet for baled hay/silage lots at the catalog price adjusted by recorded RFV, with caller prices ignored.

## What is broken or missing for an AI agent

- **No direct standing-crop or perennial-stand sale.** `sell_forage` only accepts existing hay/silage *inventory lots* (`markets.ts:953-989`), and `sell_spot` requires an inventory lot (`markets.ts:227-242`). The growing/perennial NAV bucket cannot be liquidated directly; a mid-season agent must wait for harvest, so the book value is not a liquidatable quote.
- **Double haircut on the forced basis.** The 0.85 inside `growingCropValueCents` (`crop-valuation.ts:10,48-53`) is followed by `FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85` in `assembleNav` (`scoring.ts:504`), so bankrupt/interrupted scoring marks a standing crop at 0.7225 of the biological estimate while the holding mark is 0.85. The perennial bucket gets a single 0.85 (`scoring.ts:505`). No doc reconciles the two conventions.
- **Book and realized prices use different price bases.** The growing bucket uses `referencePriceCentsPerUnit − harvestCostCentsPerUnit` (`crop-valuation.ts:41-44`); the harvest lot uses `crop.base_price.amount_cents × settledValueFactor` (`crop-completion.ts:1102-1104`); the sale uses `settledLotPriceCents` against the market quote (`market-sale-paths.ts:101-192`). There is no invariant or tool output tying these together, so "book value agrees with what sales realize" is unproven.
- `settledValueFactor` and grade are reported in sale/lot data (`markets.ts:453-469`; `tools/registry/observability.ts:819-822`), but the growing-crop `growingCropValueCents` view has no corresponding grade or factor reconciliation.

## How to fix

- Make the growing-crop book value the harvest lot's forward value: use the same `crop.base_price` and quality factor pipeline as `crop-completion.ts:1067-1104`, and keep a single haircut in `FORCED_LIQUIDATION_HAIRCUTS`.
- If a mid-season liquidation path is intended, add a `sell_standing_crop` tool that settles a bounded fraction of `growingCropValueCents` into cash/receivables and reduces the stand, with the engine quote replacing any caller price; otherwise document that the bucket is non-liquidatable and exclude it from forced-liquidation "realizable" claims.
- Add a seeded counterfactual asserting that a stand's book value at maturity and its harvested-lot value differ only by published harvest cost/quality factors, and that selling the lot moves NAV by the realized cash delta.

## Evidence

Source-verified: `crop-valuation.ts:10,34-85`; `scoring.ts:504-505,713-742`; `realism/zone-nav.ts:45-54`; `zone-observability.ts:173-198`; `crop-completion.ts:1067-1104`; `tools/registry/markets.ts:160-194,440-469,515-543,945-1024`; `engine/markets.ts:376-502`; `engine/market-sale-paths.ts:101-192`. Fixed-seed probe unavailable (see F-08); no fabricated result used.
