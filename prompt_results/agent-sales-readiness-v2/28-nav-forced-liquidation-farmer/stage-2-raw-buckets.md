# Stage 2 — Raw buckets

`collectRawSums` is live and shared by both NAV bases, so the bucket set is real rather than a published fiction. The remaining problems are calibration and reconciliation: growing crops are haircut twice and no live caller compares a book bucket with the cash a sale actually realizes for the same asset.

## What works

- `collectRawSums` (`src/farmbench/engine/scoring.ts:371-451`) sums cash, inventory book values (`:330-338` region), machinery, structures, land, livestock, apiary, receivables, prepaid, coop, automation, sensors, water rights, margin and ecosystem credits (`:409-411`), and is called by `navCore` (`:533-538`) for both bases. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- `assembleNav` (`:453-531`) applies the selected haircut table bucket by bucket; `navAssetTotalCents` (`:765-785`) and `reconcileNavBreakdown`/`assertNavBreakdownReconciles` (`:806+`) keep parts summing to the whole.
- `FORCED_LIQUIDATION_HAIRCUTS` (`:562-584`) and `RAW_HAIRCUTS` (`:590-610`) share identical keys, including ecosystem, automation, sensors and water rights. [[lat.md/crops#Crops and soil#Yield and harvest]]
- `SCORING_POLICY_HASH` (`:623-633`) versions both haircut tables, so a policy edit invalidates provenance.

## What is broken or missing for an AI agent

- `growingCropValueCents` already multiplies by `PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85` (`crop-valuation.ts:18,56-61`); `FORCED_LIQUIDATION_HAIRCUTS.growing = 0.85` (`scoring.ts:569`) then applies a second haircut, marking standing crops at 0.7225 of the biological estimate on the forced basis. (F-04)
- Inventory is priced at `lot.valueCents` while a sale settles through `settledLotPriceCents` (grade, settled-value factor, quality index, reputation, friction; `market-sale-paths.ts:109-191`), and harvest book value comes from a third pipeline (`crop-completion.ts:1129-1132`). No live caller compares them. (F-03)
- `receivables`, `prepaid`, `coop`, `landEnterprise` and `leaseRent` are haircut at par in both bases (`:571-573,580-583; :599-609`), with no realization path shown to the agent. (F-03)

## How to fix

1. Remove the in-helper 0.85 and let `FORCED_LIQUIDATION_HAIRCUTS.growing` be the single discount authority; recalibrate the remaining book estimate against harvest lot values.
2. Add `navRealizationReport(state)` and a per-sale settlement receipt (book value, quote, grade factor, cash delta, NAV delta) surfaced in `get_nav_breakdown` and the attempt manifest.
3. Add a seeded counterfactual asserting a bounded book-to-cash delta for a representative lot.

## Evidence

`scoring.ts:371-451,453-531,533-546,562-610,623-633,765-806`; `crop-valuation.ts:18,42-62`; `crop-completion.ts:1129-1132`; `market-sale-paths.ts:109-191`. Probe unavailable (EIO).
