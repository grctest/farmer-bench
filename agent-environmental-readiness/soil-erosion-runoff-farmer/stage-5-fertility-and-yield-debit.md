# Stage 5 — Fertility and yield debit

**Do lost topsoil and nutrients reduce pools and settled yield?**

## Intended design

[[lat.md/crops#Crops and soil#Yield and harvest]] says yield is potential reduced by stress factors, and [[lat.md/crops#Crops and soil#Soil]] names `nutrientMassBalance` as the reconciliation of soil nutrient pools. [[lat.md/crops#Crops and soil#Crop quality and rotation memory]] treats soil memory as a multi-year yield channel. The persona expects erosion to remove fertile topsoil (organic matter + P/K) and runoff to remove dissolved nutrients, with both reaching harvest settlement.

## What works

- **Runoff P/K debits are real and mass-balanced.** As detailed in stage 3, when `phosphorusPotassiumRunoffKgHa` returns a positive loss, `applyNutrientFlux` (`src/farmbench/engine/soil.ts:521-562`) subtracts it from `soil.phosphorusKgHa`/`potassiumKgHa`; `nutrientMassBalance` (`:707-771`) can reconcile those losses. The debit is written into `updated.soil` and carried into crop uptake and harvest (`agronomy.ts:713-720,755-774,858`).
- **Erosion reaches yield through a live multiplier.** `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:255-263`) includes `erosion = 1 − min(0.15, erosionLossKgHa / 20_000)`, so at ~1,300 kg/ha/yr the yield factor is ≈0.935 (6.5% haircut); at ≥3,000 kg/ha it saturates at the 15% cap. It is called from the agronomy quality fold (`src/farmbench/engine/agronomy.ts:988-997`) and therefore enters `physicalQuality` → `fieldCropQuality` → cumulative stand quality, which harvest settlement uses. This is a genuine debit to settled yield, not a notice. [[lat.md/crops#Crops and soil#Yield and harvest]]
- **Rotation/soil-memory neighbours are live.** `soilMemoryYieldFactor` also folds weed seedbank, herbicide carryover and phosphorus stratification (`yield.ts:258-262`); stratification is settled from tillage policy (`agronomy.ts:820-829`), so no-till's P stratification has a small live yield effect too.
- **Erosion is reported.** `buildStewardshipReport` (`src/farmbench/runner/stewardship.ts:40-72`) averages `field.erosionLossKgHa` into a multi-year stewardship view alongside organic matter, compaction, welfare and NAV. [[lat.md/runner-scripts#Scripted runs and runners#Difficulty, conduct, and stewardship]]

## What is broken or missing

- **F-02: erosion removes no fertility.** `erosionLossKgHaPerYear` produces a number that is only stored (`agronomy.ts:870`) and read by `soilMemoryYieldFactor` and the stewardship report. It is **not** applied to `soil.organicMatterPct`, `phosphorusKgHa`, `potassiumKgHa`, `activeOrganicNitrogenKgHa`, or soil depth/bulk density. There is no topsoil mass balance: kg/ha of "erosion loss" never leaves the soil pool. [[lat.md/crops#Crops and soil#Soil]]
- **The yield debit is tiny and capped.** Dividing by 20,000 and capping at 0.15 means even extreme modeled erosion cannot remove more than 15% of yield, and the ≤15% occurs only at ≥3,000 kg/ha/yr — above the table's realistic range (slope capped at 30, rain factor ~1.2, protection floor 0.05 gives a theoretical max near 3,600). Most fields sit at 1–10%, so the persona's conservation choice swings yield by a handful of percentage points.
- **F-01 nullifies the nutrient leg.** Because default P/K are below the runoff thresholds (stage 3), the only *pool* debit this persona could observe never happens. Fertility loss is therefore entirely the abstract erosion multiplier; no actual nutrients are washed away.
- **No harvest reconciliation of erosion.** Harvest settlement derives yield from `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts`; [[lat.md/crops#Crops and soil#Yield and harvest]]) and returns nutrient export capped by available pools; there is no `erosionLoss` or `runoffLoss` line in the harvest result the agent can audit. `stewardship.ts` is a report artifact, not a tool-visible observation, and does not affect score.
- **Bare-field gap carries through** (`agronomy.ts:562-563`): a field with no crop and no residue accrues no erosion rate and thus no yield debit, even if it is steep and bare.

## Verification notes

Sources opened: `src/farmbench/engine/yield.ts:255-263`, `src/farmbench/engine/agronomy.ts:713-720,755-774,820-829,858,870,988-997`, `src/farmbench/engine/soil.ts:521-562,707-771`, `src/farmbench/runner/stewardship.ts:40-72`. No runtime probe (EIO).

## Fix pointer

F-02 (turn erosion into a real topsoil/nutrient debit with mass balance), F-01 (make runoff pool debits reachable), F-10 (add a harvest/tool-visible erosion+runoff reconciliation) in [findings-and-fixes.md](findings-and-fixes.md).
