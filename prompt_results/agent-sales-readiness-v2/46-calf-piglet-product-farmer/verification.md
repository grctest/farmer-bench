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

## Enhancement pass

Re-verified every finding against the current tree (no harness, provider or lat CLI run; no dispatcher probe authorised).

- **Re-verified:** `RESIDUE_TESTED_PRODUCTS`/`PRODUCT_RESIDUE_SPECIES` (`food-safety.ts:19-30, 33-43`); `MEAT_INPUT_IDS` and curing aliases (`value-added-processing.ts:233-244, 138-149`); piglet catalog row (`livestock.json:130-145`) and mapping (`registry-livestock-sales.ts:128-130`); dead weaned aliases (`:138-141`); piglet reachability through `process_livestock` (`animal-care.ts:1228-1230`, `livestock-growth.ts:242-250`).
- **Corrected:** F46-4 - `weaned_lamb` is dead for the same reason as `weaned_piglet`.
- **New:** NEW-01 - the `process_livestock` description (1173) omits `piglet` though the handler accepts it.
- **Could not verify:** end-to-end 365-day cash/NAV and runtime dispatcher availability (harness not run; runtime not re-probed).
- **Queries used:** `piglet|weaned_piglet|weaned_lamb|weanedSaleProductId`; `RESIDUE_TESTED_PRODUCTS|PRODUCT_RESIDUE_SPECIES|MEAT_INPUT_IDS`; `speciesForLivestockProduct|sellLivestockProduct|gradeMultiplier`.
- **Evidence classes:** source-verified: F46-1..F46-4, NEW-01. committed-artifact: none. runtime-probed: none. historical: none.
