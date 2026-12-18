# Stage 8 - Products and quality grading

**Verdict: partial.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Milk catalog price | 42¢/lb | `catalog/data/products/livestock.json` `milk` `{ amount_cents: 42, unit: lb }`, note "$19/cwt anchor ~42c/lb" | source-verified | present, but D-F3: 42¢/lb = $42/cwt, ~2.2x the calibrated Class III 1750-1950¢/cwt (~18.5¢/lb midpoint); the note's arithmetic is wrong |
| Daily milk units | roughly 25/day | `animals.json` `daily_product_units_per_head 25` is **not used** for dairy; `livestock-tick-helpers.ts#productUnitsPerHead` computes the Wood curve (92.5 lb/day at peak, /4 per tick). D-F9. | source-verified | split |
| Wood output and 305-day arithmetic | yes | `calibrated-livestock.ts#woodLactationYieldLbPerDay`; 305-day integral ~23,453 lb at 92.5 lb peak (computed). D-F10. | source-verified | partial |
| Class III base and component prices from persisted components | 1750-1950¢/cwt, protein 3.1% @210¢/lb, butterfat 3.8% @245¢/lb | `CALIBRATED_DAIRY` holds exactly those; `dairy-operations.ts#milkSettlementMultiplier` applies `proteinPriceAdjustmentCentsPerCwt` + `butterfatPriceAdjustmentCentsPerCwt` over the Class III midpoint; inputs at collect are `deriveMilkComponents` from persisted herd SCC/day-in-milk, at sale the lot's persisted `milkFatPct`/`milkProteinPct`. Caller price args are ignored/echoed. | source-verified | met |
| SCC bands | +40¢ ≤100k, -75¢ 350-500k, reject ≥750k or antibiotic | `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` implements exactly that, consuming `somaticCellsPerMl` (herd thousands x1000 in `milkSettlementMultiplier`), and `antibioticScreenPositive` | source-verified | met at settlement |
| SCC limit one authority | yes | `dairy-operations.ts#milkAndBlock` is called with `sccLimit: 400` in both collect and sale; `MILK_SCC_THRESHOLDS.limit = 400`. Settlement would accept 400-750k. D-F2. | source-verified | split |
| Grade persisted on lot | premium/standard/utility | `milkGrade()` derives the label from the same priced multiplier; `registry-livestock.ts` persists `grade`, `scc`, `milkFatPct`, `milkProteinPct`, `netPriceMultiplier` on the milk lot. `MILK_GRADE_RANK` aggregates the worst grade at sale. | source-verified | met |
| Temperature/withdrawal block before grading | yes | Collect: `milkAndBlock` (withdrawal, tank >4 °C, SCC) runs before the lot is created. Sale: `milkOutletBlock` then `milkAndBlock` run before revenue settlement. Warm-tank dump share and spoilage also reduce revenue. | source-verified | met, with D-F7 (dump share applied at accrual and again at sale) |
| Tank temperature and spoilage | yes | `tankDumpShare`, `milkSpoilageShare` (hours uncollected x warmth) | source-verified | met |
| Grade reference drift | one table | `MILK_REFERENCE_FAT_PCT 3.5`/`MILK_REFERENCE_PROTEIN_PCT 3.0` differ from the calibrated 3.8/3.1 bases used by settlement; the grade label and `milkSccDiscountFactor` use the 3.5/3.0 reference | source-verified | low drift |

## Trace

- Tools: `manage_livestock action=collect` (`registry-livestock.ts`), `sell_product` (`registry-livestock-sales.ts#sellLivestockProduct`), `manage_dairy action=get_dairy_status`.
- Handler: collect draws herd product units into an inventory lot; sale prices the lot.
- Engine: `dairy-operations.ts#dailyMilkKg`, `#lactationCurveFraction`, `#deriveMilkComponents`, `#milkComponentPricing`, `#milkSettlementMultiplier`, `#milkSccDiscountFactor`, `#milkGrade`, `#milkCollectValueCents`, `#milkSettlementValueCents`, `#aggregateMilkLotQuality`, `#blendMilkSettlementMultiplier`, `#milkAndBlock`, `#milkOutletBlock`.
- Night: `advanceHerdForTick` updates SCC/mastitis/tank and `productUnits`.
- Persisted: `InventoryLotState` milk fields (`milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`), `HerdState.milkFatPct`/`milkProteinPct`.
- Observation: dairy status, lot grade and SCC, welfare issues.
- Ledger/NAV: collect debits `inventory` and credits `livestock_sales` at catalog value; sale posts proceeds against inventory book value through `livestockSaleBookValueEntries`, so the quality multiplier adjusts realized income.
- Invariants: lot quantities positive; herd SCC bounded.

## Notes / limits

- The settlement base is the 42¢/lb catalog quote, not the Class III base; `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` only normalizes component adjustments into a multiplier (D-F3).
