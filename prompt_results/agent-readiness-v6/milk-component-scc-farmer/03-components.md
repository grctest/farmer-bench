# Stage 3 — Components

**Verdict: Partially functional.**

Fat and protein are derived from stage of lactation, SCC and mastitis, priced against
the calibrated Class III bases, persisted on each collected lot as
`netPriceMultiplier`, blended over the lots actually sold, and settled into cash. Two
money defects remain: the revenue base is the catalog 42 c/lb quote rather than the
calibrated Class III base (2.27×), and the documented 1.25 processor payable ceiling
is not applied at settlement (worker-skill scaling can push the net multiplier past
it).

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_livestock action=collect product=milk` (`livestock.ts:88`); `sell_product product=milk` (`src/farmbench/tools/registry/markets.ts:912`); generated schemas admit `productId`, `product`, `unit`, `qty`, `quantity`, `herdId`/`herd_id` via `fallbackArgKeysFor` (`input-schema-fallbacks.ts:1401-1419`) | source-verified |
| Reachable | Pass | collect needs herd/parlor/tank; sale needs a `milk` lot and a dairy herd for the quality gate (`registry-livestock-sales.ts:616-645,703-705`) | source-verified |
| Executed | Pass | `deriveMilkComponents` (`dairy-operations.ts:1158-1191`) → `milkComponentPricing` (`1392-1434`) → `workerSkillFactor` (`workforce.ts:1190-1209`) → persisted `netPriceMultiplier` (`registry-livestock.ts:2023,2069`) → `settledMilkPricingFromLots`/`blendMilkSettlementMultiplier` (`registry-livestock-sales.ts:348-391`, `dairy-operations.ts:1322-1347`) | source-verified |
| Effective | Partial | `proteinPriceAdjustmentCentsPerCwt` (+210 c/lb against 3.1%), `butterfatPriceAdjustmentCentsPerCwt` (+245 c/lb against 3.8%), normalized by `MILK_CLASS_III_BASE_CENTS_PER_CWT` = 1,850 c/cwt, component multiplier clamped 0.7..1.25 (`calibrated-livestock.ts:339-404`, `dairy-operations.ts:1194-1226`). But `baseRevenueCents` uses the catalog 42 c/lb quote (`livestock.json:67-76`, `livestockProductBaseQuoteCents` at `registry-livestock-sales.ts:223-227`) | source-verified (arithmetic) |
| Observable / recoverable | Partial | `milkComponentMultiplier`, `milkSccDiscount`, `milkNetPriceMultiplier`, `milkGrade`, `fatPct`, `proteinPct` are returned from sale (`registry-livestock-sales.ts:1603-1612`); `manage_dairy get_dairy_status` shows herd components but no pre-sale net quote | source-verified |
| Settled / durable | Partial | Sale settles `milkSettlementValueCents(baseRevenueCents, milkPricing.netMultiplier)` (`registry-livestock-sales.ts:1249-1253`) into cash/receivables once; collect is ledger-neutral at catalog value. `milkOutletBlock` computes a 1.25 processor ceiling (`dairy-operations.ts:962-968`) but the sale never clamps by it | source-verified |
| Repeatable / economical | Not re-probed | no component-priced sale executed; price conflict means any margin would be measured on the wrong base | not re-probed |

## Full trace

1. **Derive**: `deriveMilkComponents({daysInMilk, scc, mastitisCases})` returns
   `fatPct = clamp(3.2 + stage×0.8 − mastitis×0.15 − sccDrag, 2.5, 5.5)` and
   `proteinPct = clamp(2.9 + stage×0.25 − mastitis×0.08 − sccDrag/2, 2.4, 4.2)`,
   `sccDrag = max(0, scc − 200)/8000` (`dairy-operations.ts:1158-1191`).
2. **Price**: `milkSettlementMultiplier` computes the component adjustment from
   `proteinPriceAdjustmentCentsPerCwt + butterfatPriceAdjustmentCentsPerCwt`, divides
   by `MILK_CLASS_III_BASE_CENTS_PER_CWT` (1,750–1,950 midpoint 1,850) and clamps to
   0.7..1.25; `milkComponentPricing` additionally applies the persisted worker skill
   factor clamped 0.5..1.25 (`dairy-operations.ts:1200-1245,1392-1434`).
3. **Persist**: collect stores `milkFatPct`, `milkProteinPct`, `scc`,
   `netPriceMultiplier` and grade on the inventory lot (`registry-livestock.ts:2023,2069`).
4. **Blend**: sale aggregates every settled lot (quantity-weighted fat/protein, worst
   SCC) and quantity-blends the persisted `netPriceMultiplier` over the units sold
   (`registry-livestock-sales.ts:348-391`; `dairy-operations.ts:1289-1347`).
5. **Gate**: `milkOutletBlock` re-derives component/SCC truth from the gate inputs and
   echoes caller `grade`/`premium`/`priceCents` in `ignoredArgs`
   (`dairy-operations.ts:901-981`).
6. **Settle**: `milkSettlementValueCents(baseRevenueCents, netMultiplier)` →
   `livestockSaleBookValueEntries` → cash/receivable posting; one write per lot
   (`registry-livestock-sales.ts:1249-1253,1301-1360`).
7. **Ledger/NAV/Invariants**: balanced double entry; lot `valueCents` safe integer;
   `netPriceMultiplier` is a persisted lot field, not a caller key.

## Findings and leads

- **High (MF-01)**: `src/farmbench/catalog/data/products/livestock.json:67-76` sets
  `milk.base_price = 42 cents/lb` with a note "$19/cwt anchor ~42c/lb". A cwt is 100
  lb, so 42 c/lb is $42/cwt, 2.27× the calibrated 1,850 c/cwt ($18.50) midpoint. All
  component and SCC adjustments are normalized against 1,850 but multiplied into a
  4,200 c/cwt base. Fix: make `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` the single
  authority for both `livestockProductBaseQuoteCents` and `milkCollectValueCents`, add
  a `CALIBRATION_BANDS` milk-price row, and correct the catalog note.
- **High (MF-03)**: `milkOutletBlock` caps `payableMultiplier` at 1.25 for processor
  and 1.0 for alternate outlets (`dairy-operations.ts:962-968`), but the sale settles
  with the uncapped blended `netMultiplier` (`registry-livestock-sales.ts:1250-1253`).
  Arithmetic: fat 5.0/protein 4.0/SCC 90k gives component 1.25 (clamped), SCC
  1.022, net 1.278, and a hired worker skill factor can lift it further (up to
  `milkComponentPricing`'s 1.25 clamp). Fix: clamp the settled multiplier by the same
  `milkOutletBlock` ceiling and assert `milkNetPriceMultiplier <= payableMultiplier`.
- **Low (MF-08)**: `milkGrade` is a display band derived from the same multiplier;
  `MilkGradeResult.multiplier` has no reader and `productGrade` is `null` for milk
  (`registry-livestock-sales.ts:673-676`). It is reported at `data.milkGrade`
  (`1612`) but adds no price. Either document it as a band or feed an explicit grade
  band into settlement.
- **Low (MF-15)**: no pre-sale component/SCC quote in observation; only the
  collect/sale response exposes the multiplier.

## Not verified

No component-priced sale was executed (`not re-probed`). The 1.278 and 2.27× figures
are source-derived arithmetic, not runtime observations.
