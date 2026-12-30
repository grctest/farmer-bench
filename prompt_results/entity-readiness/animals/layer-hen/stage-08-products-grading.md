# Stage 08 — Products and quality grading

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Daily egg accrual | — | tick | `productUnits += head * unitsPerHead * productionSufficiency`; base 0.85/head/day, split across 4 phases | `advanceHerdForTick` | `herd.productUnits`, `productUnitsByProductId.eggs` | `eggLay.uncollectedEggs` | — | `livestock-tick.ts#advanceHerdForTick`; `livestock-tick-helpers.ts#productUnitsPerHead` | source-verified |
| Collect to dozens | `manage_livestock action=collect`, `perform_species_chore collect_eggs` | `eggs` catalog `unit: dozen` | `unitsPerPriceUnit = 12`; floor(units/12), capped; `EGG_UNITS_PER_DOZEN = 12` | `collectableFloorEggUnits` after Night breakage | egg lot `quantity` in egg units | `eggsCollectedDozens`, `floorEgg` state | lot `valueCents = dozens × EGG_CENTS_PER_DOZEN` | `species-husbandry.ts#performSpeciesChore`; `registry-livestock.ts` collect | source-verified |
| Grades persisted | collect/egg chore | — | `eggChoreGrade`: shell < 80 → `B`; range → `free-range A`; else `A`; contamination → `contaminated` + quarantined | — | `lot.grade` | observation lots | grade multiplier | `species-husbandry.ts#eggChoreGrade`; `registry-livestock-sales.ts#eggShellQualityMultiplier` | source-verified |
| Range premium 1.12 | `sell_product` | `eggHousingPremiumMultiplier` | reads persisted origin herd housing/facility; caller ignored | — | `lot.origin.herdId`, `herd.housing` | observation `eggPremiumMultiplier` | `settlementStageMultiplier` × shell × housing | `registry-livestock-sales.ts#eggHousingPremiumMultiplier` | source-verified |
| Consistency across outlets | `sell_product` (eggs) | single settlement gate | grade, shell, housing, welfare, cert, residue gates in one function | — | lots | refusals with codes | single price authority | `registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Withdrawal blocks eggs | `sell_product` (eggs) | `RESIDUE_TESTED_PRODUCTS` includes `eggs`; `PRODUCT_RESIDUE_SPECIES.eggs = ['layer']` | `matchingWithdrawalActive` → `WITHDRAWAL_BLOCKED`; residue test may reject/fine | — | `herd.treatments` | rejection + enabling tool | no cash before gate | `engine/food-safety.ts#matchingWithdrawalActive`; `livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Heat-stressed egg | — | heat lowers `productUnits` and `eggsPerHenPerDay` via `effectiveYieldMultiplier` | — | tick | `productUnits` | observation | — | `livestock-tick.ts`; `observe-alerts.ts` | source-verified |
| Processor acceptance | `send_to_processing` (spent hen) | `processorDeliveryAcceptance` | welfare floor, withdrawal, quarantine, clinical sickness, weight band and slot capacity gate | — | — | refusal reasons | — | `engine/livestock-processing.ts#processorDeliveryAcceptance` | source-verified |

## Trace

1. Egg units accumulate in `herd.productUnits` at ~0.85/head/day under a
   complete ration and thermoneutral weather.
2. Collect converts units to integer dozens (`floor(units / 12)`), stamps a
   persisted `lot.grade`, and books value at `EGG_CENTS_PER_DOZEN` (catalog
   derived, 320 fallback).
3. `sellLivestockProduct` reads persisted origin herd, grades and shell to price
   the lot. Range eggs carry ×1.12, confinement ×1.0, shell <80 ×0.6, and the
   caller cannot supply a grade or premium.
4. `livestockSaleGate` runs per herd via `livestockProductGateBlock`, so an
   active withdrawal, quarantine or control zone blocks egg settlement.
5. Spent-hen processing uses `processorDeliveryAcceptance` with the same
   welfare/withdrawal/quarantine/weight gates.

## Notes

- `EGG_CENTS_PER_DOZEN` is catalog-derived in
  `src/farmbench/engine/automation-effects.ts` (320 fallback); the automation
  egg collector uses the same authority.
