# 06 — Public sale: `sell_product` engine quote and caller-price rejection

Docs: `lat.md/enterprise-economics.md#Chains and sale paths` ("caller-supplied prices cannot override them"), `lat.md/livestock.md`.
Source: `src/farmbench/tools/registry/markets.ts` (`sell_product`, line 1372 → `sellLivestockProduct` line 1539), `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 481), `#PRODUCT_PRICE_ARGS` (line 213), `#livestockProductBaseQuoteCents` (line 229), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645).

## The live chain

1. `sell_product {product:'eggs', quantity}` (`markets.ts:1372`) → for a livestock product `sellLivestockProduct(residueState, {...input, product}, context)` (`markets.ts:1539`).
2. `sellLivestockProduct` reads the catalog base (`livestockProductBaseQuoteCents(product)`; eggs `base_price.amount_cents: 320`, `unit: 'dozen'`), finds the matching egg lots, resolves the persisted grade, and calls `settledLotPriceCents({quantity, grade, marketPriceCentsPerUnit: quotedBase, basePriceCentsPerUnit: quotedBase})` (line 764).
3. `settledLotPriceCents` applies the canonical grade haircut (`qualityAdjustedPriceCents`) and returns the per-unit cents; `settleUnitCents` is then multiplied by `quantity / unitsPerPriceUnit` (12 eggs/dozen) and by `settlementStageMultiplier` (`welfareMultiplier × certification × honey channel × egg shell/housing`), then the `spotSaleFrictionCents` friction is posted separately (`markets.ts:1545-1585`).
4. Revenue is credited to cash (`proceedsAccountId: 'cash'`) for a spot sale, or to `receivables` with a scheduled pickup when `channel: 'processor'` (`pickupItem !== null`), and `recordSaleReputation(..., 'processor', revenueCents)` runs at the end.

## Runtime evidence (seed 1, 78-egg intact lot)

- `sell_product {product:'eggs', quantity:78}` → `OK`, `priceCentsPerUnit 320` (catalog base), `revenueCents 2165`, `bookValueCents 2080`, `eggShellQualityMultiplier 1`, `eggHousingPremium 1`, `residueTested: true`, `welfareScore 83`, `welfareMultiplier 1.041`, `frictionCents 5`, `netRevenueCents 2160`.
- Forged price: `sell_product {product:'eggs', quantity:78, priceCents:99999}` → `INVALID_SALE {field:'priceCents', reason:'product price is catalog-controlled'}`.
- Forged grade: a B lot sold with `{grade:'free-range A'}` → `OK`, revenue 1,169 c, `eggShellQualityMultiplier 0.6`, `ignoredCallerArgs:['grade']`.
- Processor channel: `sell_product {…, channel:'processor'}` → `OK`, `revenueCents 2165`, `channel:'processor'`, `scheduledId:'PROC-0-3-1'`, `pickupDay 17`, `dueDay 17`; the ledger posts the proceeds to `receivables`, not cash (`proceedsAccountId` in `livestockSaleBookValueEntries`; the sale data's `scheduledId`/`channel` confirm the pickup branch). Processor standing moved 50 → 51 (`lastReason: 'sale settled'`, day 3).
- `sell_product` is exposed in phases `M/A/E` (`markets.ts:1375`), matching the observed morning sale.

## What is broken or missing

- **No obvious egg-specific quote tool.** An agent has to know the catalog base (320 c/dozen) to anticipate revenue; `sales.saleableLots` gives it 0 base / 1 c quote and the wrong enabling tool (see 01). The `eggLay` block advertises `perform_species_chore action=collect_eggs`, not `sell_product`.
- **The processor channel books revenue to `receivables` but there is no scheduled-pickup view** in the observation (`state.scheduled` has the row, but `sales` does not surface it); an agent that sells everything processor will see cash unchanged and must infer the receivable. (`cashBefore`/`cashAfter` are unchanged by the processor sale because the ledger proceeds go to `receivables`.)
- **Reputation is recorded under `'processor'` for every egg sale**, including spot cash sales (`recordSaleReputation({...}, 'processor', revenueCents)` at the end of `sellLivestockProduct`), so a cash egg sale also lifts processor standing.
- **Sale friction is not previewed** anywhere: the quote shows 320 c/dozen, the actual cash is 2,165 c minus 5 c friction (and `netRevenueCents 2160`). Minor, but the agent's expected revenue is off by the friction amount.

## Fixes

1. Expose an egg quote readout (see 01) built from `livestockProductBaseQuoteCents × eggShellQualityMultiplier × eggHousingPremiumMultiplier × welfareMultiplier` and name `sell_product` as the enabling tool.
2. In `sellLivestockProduct`, record reputation against the actual counterparty (`channel === 'processor' ? 'processor' : 'elevator'` / spot buyer) instead of hard-coding `'processor'`.
3. Publish the scheduled pickup (`scheduled` rows) in `sales` so a processor sale's receivable is visible before the pickup day.
4. Surface `frictionCents`/`netRevenueCents` in the sale quote preview.
