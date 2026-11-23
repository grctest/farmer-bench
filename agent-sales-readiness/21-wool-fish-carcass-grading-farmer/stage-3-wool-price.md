# Stage 3 — Wool price

The question is whether `WOOL_CENTS_PER_LB` is actually applied to a settled payment. It is partly: the constant is used by `shearWool` to book the wool lot's value, and the catalog wool base price happens to be the same 113 cents/lb, so `sell_product wool` pays the expected amount. But `WOOL_CENTS_PER_LB` itself is not on the payment path — cash is computed from the catalog price times a quality multiplier — and the lot's grade is hardcoded `A`, so no wool grade can change the realized price.

## What works

- `WOOL_CENTS_PER_LB = 113` (`src/farmbench/engine/animal-enterprises.ts:22`) is read by `shearWool` at `:164-165`: quantity is `head × WOOL_KG_PER_HEAD / KG_PER_LB` and `valueCents = quantityLb × WOOL_CENTS_PER_LB`. The tool `shear_wool` is registered in the `livestock` domain with `M/A/E` phases and calls `shearWool` with `herdId` (`src/farmbench/tools/registry/crop-animal-expansion.ts:332-354`). [[lat.md/livestock-systems]]
- The catalog wool product also prices at 113 cents/lb (`src/farmbench/catalog/data/products/livestock.json:83-97`), and `sellLivestockProduct` computes `baseRevenueCents` from `product.base_price.amount_cents × quantity × ... × productQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`) then posts a balanced `cash` debit / `inventory` + `livestock_sales` credit (`:643-671`) and updates `finance.cashCents` from the ledger (`:673-685`). [[lat.md/enterprise-economics]]
- Caller-supplied prices are rejected: `PRODUCT_PRICE_ARGS` lists `price`, `priceCents`, `unitPriceCents`, etc. and any such key returns `INVALID_SALE` with `reason: 'product price is catalog-controlled'` (`registry-livestock-sales.ts:100-110,156-168`). The sale quantity is also bounded by available lots (`:255-265`) and the unit basis is the catalog unit (`:213-219`).
- The wool lot's book value is removed from inventory at sale (`registry-livestock-sales.ts:612-634`) so there is no double-count of the clipped value in NAV.

## What is broken or missing for an AI agent

- **The published rate is not a settlement rate.** `WOOL_CENTS_PER_LB` only sets `lot.valueCents` (`animal-enterprises.ts:165`); the paid cash comes from the catalog's `base_price.amount_cents` (`registry-livestock-sales.ts:551-557`). The two equal 113 today by duplication, not by wiring; a catalog repricing would silently create a phantom gain/loss equal to the difference in the `livestock_sales` balancing entry (`:653-664`).
- **No wool grading exists.** `shearWool` writes `grade: 'A'` unconditionally (`animal-enterprises.ts:183`), so `gradeMultiplier` (`:235` in `registry-livestock-sales.ts`) always reads the `A` band = 1 (`src/farmbench/engine/market-sale-paths.ts:200-220`). Wool from a neglected or sick flock earns the same price per pound as wool from a well-kept one (herd health only affects the herd, not the clip lot).
- **Shearing is once-per-year and quantity-only.** `woolLastShearYearIndex` blocks a second clip in the same year (`animal-enterprises.ts:160-162`), and the tool result reports only `quantityLb` (`crop-animal-expansion.ts:345-351`) — no grade, price or expected revenue is returned to the agent.

## How to fix

- Make `shearWool` derive `valueCents` from the catalog wool product passed through the tool context (or delete `WOOL_CENTS_PER_LB` and let `sell_product` be the single price source), so one rate cannot drift from the other.
- Add a `woolGrade(herd, clipQuality)` helper (fibre diameter/staple/contamination are plausible state signals) and write its grade into the clip lot; assert in `sellLivestockProduct` that `gradeMultiplier` changes `revenueCents` for an otherwise identical herd.
- Return `grade`, `valueCents` and the enabling `sell_product` arguments from the `shear_wool` tool result (`crop-animal-expansion.ts:345-351`).
- Add a seeded unit/integration test comparing cash after selling an `A` clip versus a `B` clip.

## Evidence

Source-verified caller chain: `WOOL_CENTS_PER_LB` defined `animal-enterprises.ts:22`, sole caller `shearWool:165`; `shear_wool` tool `crop-animal-expansion.ts:332-354`; catalog `products/livestock.json:83-97`; sale path `registry-livestock-sales.ts:100-110,156-168,213-219,255-265,551-557,612-671,673-685`; grade table `market-sale-paths.ts:200-220`. [[lat.md/catalog-domains]] [[lat.md/validity#Calibration and performance]]. The fixed-seed probe did not complete; see folder README.
