# Verification - 46 calf-piglet-product farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Every claim below is a file/symbol read; runtime behavior is marked "not re-probed".

## What was verified (source)

- Catalog rows: `beef-calf` and `piglet` in `src/farmbench/catalog/data/products/livestock.json:114-145`, both category `livestock`, unit `head`.
- Species mapping: `speciesForLivestockProduct`, `speciesIdsForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-170`), `weanedSaleProductId`, `weanEligibility`, `weanedHeadPremiumCents` (`src/farmbench/engine/livestock-growth.ts:230-333`).
- Grade settlement: `calfCullGrade` and lot stamping (`src/farmbench/tools/registry/animal-care.ts:1340-1450`), grade-to-price (`registry-livestock-sales.ts:663-711`), canonical table (`src/farmbench/engine/market-sale-paths.ts:740-744`).
- Sale call: `sell_product` registration (`src/farmbench/tools/registry/markets.ts:900-905`), caller-price rejection (`registry-livestock-sales.ts:191-202,519-531`).
- Mutation: `removeHead`/`removeHeadAndValue` (`animal-care.ts:1402-1408`; `src/farmbench/engine/livestock-value.ts:201-271`), lot provenance (`animal-care.ts:1415-1460`), double-removal guard (`registry-livestock-sales.ts:1350-1391`).
- Settlement: ledger entries and reputation (`registry-livestock-sales.ts:1499-1540`); NAV (`src/farmbench/engine/scoring.ts:835,929`; `observe.ts:605`).

## What was not verified

- No fixed-seed 365-day run, no dispatcher invocation, no cash/NAV measurement. **Runtime not re-probed.**
- Absolute price calibration of `beef-calf`/`piglet` (both `low` confidence, provisional).

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Piglet and beef-calf rows exist and map to species | livestock.json:114-145; registry-livestock-sales.ts:128-155 | source-verified |
| Grade reaches settlement via `settledLotPriceCents` | registry-livestock-sales.ts:663-711; market-sale-paths.ts:740-744 | source-verified |
| Caller price rejected | registry-livestock-sales.ts:519-531 | source-verified |
| Beef-calf reverse map excludes dairy_cow | registry-livestock-sales.ts:141-143,157-170; livestock-growth.ts:242-254 | source-verified |
| Weaned-lot `head` silently ignored | registry-livestock-sales.ts:1384-1391 | source-verified |
| Fixed-seed cash/NAV outcome | none executed | runtime not re-probed |
