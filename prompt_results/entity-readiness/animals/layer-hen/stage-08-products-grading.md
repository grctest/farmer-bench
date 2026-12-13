# Stage 8 - Products and quality grading

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Eggs accrue at the catalog rate, convert to dozens, carry persisted shell/grade/origin truth, earn the range premium only from persisted origin, and contaminated lots are refused at every outlet.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `collect` (eggs), `process_livestock` (spent-hens), `sell_product`, direct channels. |
| Reachable | PASS | Collection requires a daily collectable product and accrued units; sale requires an inventory lot. |
| Executed | PASS | Collection books `unit: 'egg'` lots at 1/12 of the dozen anchor; sale settles from lot grade. |
| Effective | PASS | Price = 320c/dozen x shell multiplier x range premium x grade x welfare/certification; contamination floors it.
| Observable | PASS | Shell/grade in lot, contamination refusal `UNSOUND_LOT`, sale data reports lot lineage.
| Settled / durable | PASS | Lots persist; cash posts once at sale.
| Repeatable | PASS | Daily egg accrual; a second sale works.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Egg accrual | engine | layer herd | `updateLivestock` | `productUnits += unitsPerHead x head` | `advanceHerdForTick` | `herd.productUnits` | herd detail product units | none | `livestock-tick-helpers.ts#productUnitsPerHead` | source-verified |
| Collect | `manage_livestock action=collect {product: eggs}` | daily collectable | `collectLivestock` | converts 12 units/dozen to an `egg` lot with origin; debits herd units | n/a | inventory lot, herd units | result | inventory debit / livestock sales credit | `registry-livestock.ts#collectLivestock` | source-verified |
| Grade | at collection/sale | lot fields | `eggShellQualityMultiplier`, `eggLotShellMultiplier`, `worstGrade` | multiplier from persisted batch shell and lot grade | n/a | lot grade | sale data | price | `registry-livestock-sales.ts#eggShellQualityMultiplier` | source-verified |
| Range premium | at sale | layer product | `eggHousingPremiumMultiplier` | 1.12 for freerange seam, else 1 | n/a | reads lot origin herd housing | sale data | price | `registry-livestock-sales.ts#eggHousingPremiumMultiplier` | source-verified |
| Contamination | at sale | egg lot | `eggLotContaminationShare` -> `lotFoodSafetyBlock` | refuses `UNSOUND_LOT`; disposal is the only cure | n/a | persisted contamination stamp | refusal | zero | `food-safety.ts#eggLotContaminationShare`; `#disposeContaminatedEggs` | source-verified |
| Floor eggs | Night | registered poultry | `floorEggNightPatch` | degrades accrued floor eggs, deducts units, broodiness multiplier | `advanceSpeciesChoresNight` | `floorEggAgeDays`, egg bucket | `FLOOR_EGG_DEGRADED` naming collect_eggs | loss | `species-husbandry.ts#floorEggNightPatch`; `poultry.ts#floorEggDegradationFor` | source-verified |
| Cold chain | Night | registered poultry | `advanceSpeciesChoresNight` | warm storage haircut 7 d, spoil 14 d, stale 21 d | same | lot age/temperature | notices | loss | `species-husbandry.ts` egg storage constants | source-verified |
| Spent hens | `process_livestock {product: spent-hens}` | layer herd | `process_livestock` | mints spent-hens lot at catalog 150c/head | n/a | inventory lot | result | later `sell_product` | `tools/registry/animal-care.ts#process_livestock`; `animal-enterprises.ts#livestockProductLotAmounts` | source-verified |

## Findings in this stage

None. (Spent-hen pricing is Stage 9 / L-F02.)

## Positive evidence

- The daily egg count is integer-converted: `unitsPerPriceUnit = 12` for a dozen-priced egg product, and inventory lots use the `egg` unit, so a fractional accrual cannot be sold as a whole dozen.
- Range premium is decided from the lot's persisted `origin.herdId`, with `welfareHerds[0]` only as a fallback; a caller-supplied premium argument is never read.
- Contaminated egg lots are refused by the shared consumption gate and floored in cash pricing; only a once-keyed zero-value disposal clears them.
- Floor eggs age into breakage/contamination with a union loss (no double subtraction) and a bounded broodiness lay debit.

## Negative evidence / gaps

- Egg grade is driven by batch shell quality and lot grade; there is no explicit per-egg size grade ladder (the hidden-weight grade of the real egg industry is not modelled). This is a scope simplification, not a defect against the documented model.
