# Stage 5 - Harvest export and profit

Does a fixed-seed 365-day year make nutrient physiology consequential?

**Status: partially verifiable source-side; runtime not re-probed.**

## Source trace

1. Export: `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`
   computes removal with `nutrient-demand.ts#cropNutrientRemovalKgHa`, reduces legume
   N by the fixation fraction, exports only the net above what the stand already took,
   bounds the extra export by the live pools, and returns the remainder to
   `activeOrganicNitrogenKgHa` / P / K.
2. Yield link: harvest biological yield is `yieldPotentialPerAcre x cumulativeQuality`
   (see `lat.md/crops.md#Yield and harvest`), and `cumulativeQuality` includes the
   nutrient and pH channels from stage 4. A nutrient-capped stand therefore harvests
   less, and the harvest lot is worth less.
3. Cost link: fertilizer inventory is consumed at completion and expensed to the
   `fertilizer` account (`crop-operations.ts#applyFertilizerWorkOrder`); over-application
   also burns quality. Profit is therefore sensitive to both under- and
   over-supply.
4. Season driver: `farmbench run --driver scripted_farm_year` is the deterministic
   full-year driver; the published fixed-seed result is
   `docs/reference/scripted-year-baseline.json`. The audit did not run it.

## What works

- Harvest export is a real pool withdrawal, capped by the pool, so a high-yield year
  cannot overdraw N/P/K silently.
- Returned nutrients go back to the organic/P/K pools, so a following season sees
  the residue.
- Nutrient stress is priced twice: lower yield at harvest and wasted input cost.

## What cannot be claimed here

- The actual profit delta of a nutrient-aware versus nutrient-blind season was not
  measured in this pass. The scripted driver is a regression driver, not an agent
  evaluation (`README.md`), and no runtime probe is allowed in this rerun.
- Whether the scripted driver's fertilizer program is agronomically sufficient is a
  driver-design question, not an engine question; source review shows the engine
  would price the difference if the driver applied different rates.

## Verdict

The physiology is consequential by construction: it multiplies the same cumulative
quality that sets harvested yield and is charged against real input cost. A future
runtime pass should measure the delta; this audit only proves the wiring.
