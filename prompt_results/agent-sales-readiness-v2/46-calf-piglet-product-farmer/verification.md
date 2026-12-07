# Verification — 46 calf-piglet-product farmer

## Fixed evidence setup
- Seed: 42; ruleset: current (`realism_v1` baseline); opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime **not re-probed**.

## Verified (source-verified)
- `livestock.json` contains `beef-calf` (114-129) and `piglet` (130-145).
- `speciesForLivestockProduct` maps `piglet`→`swine`, `beef-calf`→`beef_cow_calf`; unmapped ids are refused, not rerouted (registry-livestock-sales.ts:118-178, 454-463).
- `gradeMultiplier` folds into `productQualityMultiplier` and reaches revenue (559-583, 1102-1109).
- `sellLivestockProduct` rejects caller price args (435-447), posts cash/receivables, book value and reputation (1343-1397).
- `piglet` is absent from `RESIDUE_TESTED_PRODUCTS`/`PRODUCT_RESIDUE_SPECIES` and from `MEAT_INPUT_IDS`.

## Not verified
- End-to-end 365-day cash/NAV for a piglet or calf sale (harness not run).
- Runtime dispatcher availability of `sell_product` for each species.

## Queries used
- `beef-calf|piglet` across `src/farmbench`
- `sellLivestockProduct|speciesForLivestockProduct|gradeMultiplier`
- `weanedSaleProductId|weaned_piglet|weaned_lamb`
- `residueTestRequired|RESIDUE_TESTED_PRODUCTS`

## Evidence-class summary
source-verified: F46-1..F46-4. runtime-probed: none. committed-artifact: none. historical: none.
