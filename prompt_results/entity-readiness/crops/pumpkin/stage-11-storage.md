# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Fully functional.** A produce cool-holding path - not grain-bin logic - exists for pumpkin, with the 7-14 day holding window, explicit chilling injury below 10 C, warm/wet rot acceleration and Night value/grade decay that reaches the sale price.

## Claim under test

Store at 10-13 C and 70-75% RH for only 7-14 days; chilling below 10 C injures. `advanceStoredCropQuality` must degrade grade over the window, warm/wet holding must accelerate rot, sub-10 C holding must inflict chilling injury rather than preserve the lot, and spoilage must reach `settledLotPriceCents`. `binMixingSpoilageShare`/`siloHeatingRisk` apply only where genuine.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Produce holding profile | Present | Grain handling pumpkin: 10-13 C, 70-75% RH, short-term holding 168-336 h, `handling_notes` "produce storage, not grain drying" | source-verified |
| Cool-holding tool | Live | `hold_produce` (order 26.6, storage domain, M/A/E) records actual temperature/RH; caller price/grade ignored; `NON_PRODUCE_CROP` for non-produce | source-verified |
| Holding clock and rot | Live | `crop-quality.ts#produceHoldingLoss`: time base 22%, heat/wet/dry/humidity adders, cap 0.85, grade `rotted` at >= 20% | source-verified |
| Chilling injury | Live | `PUMPKIN_CHILLING_INJURY_MAX_C = 10`; below 10 C writes `chillingPct` up to 30 and grade `chilled` | source-verified |
| Night decay | Live | `advanceStoredCropQuality` produce branch applies the loss to `valueCents` and grade each Night from the persisted holding conditions | source-verified |
| Spoilage reaches sale price | Live | Reduced `valueCents` and downgraded grade are read by `effectiveGradeForLot` and `settledLotPriceCents` | source-verified |
| Bruise floor | Live | Harvest bruise raises the holding loss floor, so a bruised lot rots faster | source-verified |
| Bin mixing / silo heating | Correctly not applied | Those are grain/oilseed paths on `storageStructureId` lots; pumpkin uses the produce holding branch. `siloHeatingRiskLots` keys on a lot handling class of oilseed, which pumpkin is not | source-verified |
| Bin-entry safety | Live (general) | `bin-entry.ts#resolveBinEntrySafety` gates confined-space entry; a produce holding lot does not enter a grain bin | source-verified |

## Trace

- Hold: `hold_produce` -> `produceHoldingLoss` (projection) -> `storageQuality {holdingTempC, holdingRhPct, storedDay}` persisted on the lot.
- Night: `advanceStoredCropQuality` (agronomy Night pass) -> produce branch -> `valueCents`, `grade`, `chillingPct`, `storageLossPct`.
- Sale: `effectiveGradeForLot` + `settledLotPriceCents`.
- Invariants: storage quality bounded, non-negative value, inventory id uniqueness.

## Notes

- Holding is free of cash cost; the cost is borne as value/grade loss. That matches the documented design (the catalog prices rot, not rent).
- There is no cooler-capacity requirement for produce holding (unlike flower coolers); the holding conditions are the agent's recorded readings and the catalog band prices them.
