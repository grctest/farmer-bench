# Stage 8 - Products and quality grading (milk, calf, cull)

**Status: Partially functional (source-verified).** Wood-curve output, component/SCC pricing, lot grades and calf/cull products are live. The milk catalog price is 2.2x its own documented anchor, newborn calves count as milking head, and the published RHA band is not reached at the peak midpoint.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Milk 42 c/lb, beef-calf 150,000 c/head, cull-cow 140,000 c/head, manure 2 c/kg | `sell_product` | `catalog/data/products/livestock.json` (milk note "$19/cwt anchor ~42c/lb"); `speciesForLivestockProduct` | catalog | market report | product sale | source-verified |
| ~25 product units/day | tick | `animals.json` daily_product_units_per_head=25; `productUnitsPerHead` dairy branch (Wood x 2.20462 x missed x dump x SCC/mastitis x yield x parlor) | `productUnits` | status | lot quantity | source-verified |
| Wood curve peak at days 50-60 | readout | `calibrated-livestock.ts#woodLactationYieldLbPerDay` (b=0.2, c=0.0035; peak day 57.1) | `lactationDay` | status | lb/day | source-verified |
| 305-day total supports RHA 24,500-26,500 | readout | `CALIBRATED_DAIRY.rollingHerdAverageLbPerYear`; source-derived 305-day sum at 92.5 lb peak = 23,453 lb | n/a | n/a | n/a | source-verified |
| Class III 1750-1950 c/cwt, protein 3.1 % at 210 c/lb, fat 3.8 % at 245 c/lb | sale | `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt`, `#proteinAdjustmentCentsPerLb`, `#butterfatAdjustmentCentsPerLb`; `dairy-operations.ts#milkSettlementMultiplier` | lot quality | receipt | price multiplier | source-verified |
| Components from persisted cow state | sale | `deriveMilkComponents` (days in milk, SCC, mastitis) -> `livestock-tick.ts` herd fat/protein | `milkFatPct`, `milkProteinPct` | status | multiplier | source-verified |
| Grade persisted on the lot | collect/sale | `milkGrade` (premium/standard/utility) stamped at collection; `settledMilkPricingFromLots` | lot grade | readout | price | source-verified |
| Temperature/withdrawal block before grade | sale | `milkAndBlock`, `milkOutletBlock`, `livestockSaleGate`, `milkHoldStatus` | herd/tank | rejection codes | none | source-verified |
| Calf head is milked | tick | `productUnitsPerHead` multiplies per-head yield by `headAfterFox`; calving adds litter to `herd.head` | `head` | status | milk | source-verified |

## Trace

Collection books milk at catalog value with the herd's component/SCC quality frozen on the lot. Settlement reads that lot quality through `milkSettlementMultiplier`, whose component adjustment is scaled by the Class III base, then applies tank dump and spoilage. The Wood curve is evaluated per cow-day from `lactationDay`; the result is multiplied by herd head, so every animal in the herd - including a newborn calf - is treated as a milking unit for the day's yield.

## Findings

- **DC-03 (High):** the milk catalog price contradicts its own anchor by 2.2x.
  `products/livestock.json` sets milk to `42` c/lb with the note "$19/cwt anchor
  ~42c/lb", but $19/cwt = 19 c/lb (42 c is 19 c/lb expressed per **kg**:
  19 x 2.2046 = 41.9). The 42 is consumed directly by
  `livestockProductBaseQuoteCents`, so every milk sale pays 2.2x the documented
  Class III anchor, while component/SCC adjustments are computed against the
  1,850 c/cwt Class III base. Fix: set milk `base_price.amount_cents` to `19`
  (unit lb) or change the unit to kg and the lot unit with it.
  Positive regression: 25 lb/day settles at 475 c before quality, matching
  $19/cwt. Negative regression: component fat/protein multipliers still apply.
- **DC-06 (Medium):** newborn calves are counted as milking head. `advanceHerdGestation`
  adds the litter to the same `herd.head` that multiplies per-head milk in
  `productUnitsPerHead`/`updateLivestock`. A calving permanently raises the milk
  base by one head until the calf is sold. Fix: track lactating head separately
  (a `milkingHead` seam) and multiply yield by that. Positive: a calving does not
  raise milk. Negative: dry-off still zeroes the yield.
- **DC-10 (Low):** at the peak midpoint (92.5 lb/day) the Wood curve sums to
  ~23,453 lb over 305 days, below the published RHA band 24,500-26,500; only the
  top of the 85-100 peak band reaches it. Fix: raise the scale or narrow the
  published band. Positive: the midpoint lands inside the band. Negative: the
  peak-day shape is unchanged.
