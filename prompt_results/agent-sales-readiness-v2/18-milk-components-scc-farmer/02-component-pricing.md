# Stage 2 - Component pricing

**Persona objective:** butterfat and protein are the edge; a change in either must move the milk check, and the agent must be able to see it move.

**Docs read:** `lat.md/livestock.md` (Dairy and processing), `lat.md/enterprise-economics.md` (Chains and sale paths), `lat.md/marketing-channels.md` (Elevator and freight, grade authority).

## Documented intent

`deriveMilkComponents` and `milkComponentPricing` derive and price components, `milkSccDiscountFactor` discounts high cell counts, and the calibrated dairy rules (Class III bases, 3.1%/3.8% component gates) live in `CALIBRATED_DAIRY` (`lat.md/livestock.md`). Settlement uses the engine's graded quote and caller prices cannot override it (`lat.md/enterprise-economics.md`).

## Traced chain (live callers)

```
Night tick (livestock-tick.ts)
  deriveMilkComponents(daysInMilk, scc, mastitis)
  -> herd.milkFatPct / milkProteinPct / scc / mastitis
manage_livestock action=collect (registry-livestock.ts#collectLivestock)
  -> milkComponentPricing({fatPct, proteinPct, scc, skillFactor})
     -> milkSettlementMultiplier
        -> proteinPriceAdjustmentCentsPerCwt
        -> butterfatPriceAdjustmentCentsPerCwt
        -> sccPriceAdjustmentCentsPerCwt
  -> milkCollectValueCents(catalog base, stockUnits)   // lot book value
  -> lot.netPriceMultiplier / milkFatPct / milkProteinPct / scc / grade persisted
sell_product (markets.ts) -> sellLivestockProduct
  -> settledMilkPricingFromLots -> aggregateMilkLotQuality + blendMilkSettlementMultiplier
  -> milkSettlementValueCents(baseRevenue, netMultiplier)
  -> livestockSaleBookValueEntries -> ledger (cash/receivable)
```

The multiplier is applied **once**: at collect only the lot metadata is written and the book value is the catalog base ("Component/SCC pricing is applied once, at settlement in sellLivestockProduct", `registry-livestock.ts`).

## Probe result (P2, fixed inputs)

| fat % | protein % | SCC (k/mL) | component | SCC discount | net | grade |
| --- | --- | --- | --- | --- | --- | --- |
| 3.5 | 3.0 | 100 | 0.949 | 1.022 | 0.970 | premium |
| 3.5 | 3.0 | 300 | 0.949 | 1.000 | 0.949 | standard |
| 4.5 | 3.4 | 100 | 1.127 | 1.022 | 1.151 | premium |
| 4.5 | 3.4 | 400 | 1.127 | 0.959 | 1.081 | standard |
| 2.6 | 2.5 | 600 | 0.773 | 1.000 | 0.773 | utility |

Components do change the payable multiplier, and the multiplier is what `milkSettlementValueCents` applies. The mechanism is real.

## What works

- Fat and protein adjustments are computed against the calibrated 3.8%/3.1% bases and clamped to a 0.7-1.25 component band (`calibrated-livestock.ts#proteinPriceAdjustmentCentsPerCwt`, `#butterfatPriceAdjustmentCentsPerCwt`, `dairy-operations.ts#milkSettlementMultiplier`).
- The milker's skill factor is applied from the bound worker seam, not a caller argument (`registry-livestock.ts#collectLivestock`, `workerSkillFactor`).
- A persisted lot keeps its collection-time multiplier, and a sale over several lots blends by sold quantity (`dairy-operations.ts#blendMilkSettlementMultiplier`).

## What is broken

1. **The base the multiplier prices is 2.27x the calibrated base.** The milk product is `base_price: 42 cents/lb` (`catalog/data/products/livestock.json`), i.e. 4,200 cents/cwt, while `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` is 1,750-1,950 (midpoint 1,850) and the catalog note itself says "$19/cwt anchor ~42c/lb" - 42c/lb is $42/cwt, not $19/cwt. `milkSettlementMultiplier` divides every adjustment by `MILK_CLASS_III_BASE_CENTS_PER_CWT` (1,850) but the adjustment is then multiplied into a 4,200-cent base. The same milk is valued at 42c/lb when collected/sold (`milkCollectValueCents`) and at the calibrated ~18.5c/lb when dumped (`dumpedMilkLossCents`). See F-01.
2. **Components are volume-only.** `deriveMilkComponents` returns `rationBasis: 'volume-only'`; feed ration, breed and component testing do not enter. The persisted `componentTestYearIndex/Day` have no writer (F-15).
3. **Processing discards the component value.** A raw milk lot collected with `unit: kg` carries `netPriceMultiplier`, but `processValueAddedBatch` books the finished good at `source.valueCents + costs` and sells it at `PROCESSING_LINES[kind].salePriceCentsPerKg` (`value-added-processing.ts#finishedGoodPriceCentsPerKg`). A 0.7-multiplier lot and a 1.25-multiplier lot make the same butter/cheese. See F-09.

## Fixes

- Put one milk price authority in `CALIBRATED_DAIRY` and derive the catalog milk `base_price` from the Class III midpoint (or correct the catalog to 19c/lb and update `dumpedMilkLossCents` to the same base). Add a calibration band so a future edit cannot split them again.
- Carry `netPriceMultiplier` (and SCC evidence) into `ProcessingBatchState` and scale the finished-good value or gate its price.
- Either add a ration/component test input to `deriveMilkComponents` or state `volume-only` in the agent-facing result (it currently only appears in the internal return).
