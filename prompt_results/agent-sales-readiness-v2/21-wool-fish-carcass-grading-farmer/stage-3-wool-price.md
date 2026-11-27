# Stage 3 — Wool price

The agent needs `WOOL_CENTS_PER_LB` to be applied to a settled payment. **Partly works:** the constant is real and is used to value the minted wool lot, but cash is priced from the catalog product, so the constant is a book-value basis rather than a payment rate.

## What works

- `WOOL_CENTS_PER_LB = 113` and `WOOL_KG_PER_HEAD = 3.5` are published constants (`src/farmbench/engine/animal-enterprises.ts:20-23`). `shearWool` computes `quantityLb = round(head × WOOL_KG_PER_HEAD / KG_PER_LB)` and `valueCents = quantityLb × WOOL_CENTS_PER_LB` (`:164-165`), then mints a `wool` lot with that quantity/value (`:175-185`).
- `sellLivestockProduct` accepts `wool` through `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:82-84`), rejects caller price keys (`:132-142,214-227`), and posts real cash plus a book-value inventory credit (`:704-710,763-785,843-896`). [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **F-05:** the constant's only caller is `shearWool:165`. Cash price comes from `product.base_price.amount_cents` in `sellLivestockProduct:704-710`; book value only adjusts the `inventory` and `livestock_sales` split (`:850-869`). The two numbers happen to agree today; a catalog reprice would post a phantom gain/loss rather than a clean price change.
- **F-01:** because the wool lot's `grade` is hardcoded `'A'` (`animal-enterprises.ts:183`), the live `gradeMultiplier` path (`registry-livestock-sales.ts:323-346`) returns 1 for every wool sale; a better or worse clip cannot be paid differently.
- No tool reports the applied per-pound wool rate, so an agent cannot reconcile the catalog quote against the constant in `get_observation`.

## How to fix

1. Make `shearWool` read the catalog wool price (or delete `WOOL_CENTS_PER_LB`) so book value and cash share one source.
2. Emit a state-derived wool grade and report `productQualityMultiplier` and `priceCentsPerUnit` in the sale result (the result already reports the multiplier at `:906`).
3. Add a seeded test that a catalog wool price change flows to both `lot.valueCents` and `revenueCents`. [[lat.md/catalog-domains#Products, markets, and finance]]

## Evidence

`src/farmbench/engine/animal-enterprises.ts:20-23,149-188`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:82-84,132-142,214-227,323-346,704-710,763-785,843-906`; `src/farmbench/catalog/data/products/livestock.json`. [[lat.md/enterprise-economics]] Probe unavailable (shared-mount EIO), see folder README.
