# Stand recovery and yield effect

## Scope

Final population feeding yield factors; is the crust penalty real, reconciled, and settled at harvest?

## What works

- **Crust loss is reconciled into the yield path on a whole-field stand.** In `createAgronomySystem`, `crustEmergenceFactor` multiplies `physicalQuality`, which is one channel of the per-tick quality product in `advanceFieldCrop` (`cumulativeQuality`). At harvest, [`biologicalYield`](../../../src/farmbench/engine/yield.ts#L29) applies `yieldPotentialPerAcre × cumulativeQuality`, and [`harvestedYield`](../../../src/farmbench/engine/yield.ts#L76) applies harvest efficiency and delay spoilage. The crust penalty is therefore a real multiplicative yield loss. *source-verified, runtime-probed.*
- **The probe showed the quality penalty**: after a 20.96% crust loss the legacy stand's `cumulativeQuality` fell to ~0.895–0.889 on days 56–62 (it had been ~1.0 fresh), and `yieldPotentialPerAcre` was 127.15 before replant. *runtime-probed.*
- **Replanting creates a fresh stand with new window losses**: after the day-60 replant, `yieldPotentialPerAcre` fell to 103.71 and `cumulativeQuality` reset to the new stand (0.837 after one day), while `plantingDay` moved from 54 to 60. The later planting window is priced through `plantingFitness` (calibrated planting yield factor). *runtime-probed.*
- **Harvest settlement is bounded and reconciled**: harvest sums to a graded, dried lot via `crop-completion-harvest.ts`, and `harvestSummaries` reconcile revenue minus cost. *source-verified.*
- **Yield limiters explain the number** through the bounded `explain.yieldLimiters` block in field observation (built from the same harvest helpers). *source-verified.*

## What is broken or missing for an AI agent

1. **On default zoned fields the crust penalty never reaches yield**, because the zone quality callback has no crust factor (see stage 3). The harvested yield is therefore unaffected by a 27.1 mm post-planting rain on seed 1. *runtime-probed, source-verified.*
2. **`emergedPlantsPerAcre` is not itself a yield factor.** `yieldPotential` uses the planting-time `populationFactor` (seed count × final-stand fraction) and `seedQuality`; the post-emergence population is only carried through the quality product via `crustEmergenceFactor`. A crust-thinned stand can therefore read as 17,665 plants while its `yieldPotentialPerAcre` is unchanged (127.15 in the probe); only `cumulativeQuality` reflects the loss. An agent cannot reconcile final stand to yield directly from the observation. *runtime-probed, source-verified.*
3. **Replanting wipes the accumulated crust quality loss.** The fresh stand's `cumulativeQuality` resets to the new-stand value, so the pre-replant crust penalty is discarded (not settled as a partial loss or carried as a deduction). The only priced cost is the later planting window + seed, which is defensible but should be disclosed as a reset rather than a "hold the loss". *runtime-probed, source-verified.*
4. **No harvest-time breakdown attributes yield loss to crusting.** `explain.yieldLimiters` is built from harvest helpers (`harvestExplainView`) that do not include the crust factor, so an agent sees lower `cumulativeQuality` but no `crusting` limiter row. *source-verified.*
5. **Fresh-stand telemetry is incomplete for zones** (no `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`); a zoned harvest therefore cannot be reconciled to the population decision.

## Fixes

- Apply `crustEmergenceFactor` in the zone quality channel and include a `crusting` entry in `yieldLimiters` (with its loss share) for both whole-field and zoned harvest explanation.
- Consider a `finalPopulationFactor` derived from `emergedPlantsPerAcre / targetPlantsPerAcre` in `harvestedYield` (or state clearly that crust loss is modeled entirely in the quality channel), so stand count and yield reconcile.
- Carry the pre-replant accumulated quality into a one-time yield/quality penalty, or expose a `replantReset` marker in harvest summaries so the decision is auditable.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`.
- Probe: seed 1 legacy whole-field days 55–61 (cumulativeQuality, yieldPotential before/after replant, emerged/target).
- Related docs: [`lat.md/crops.md`](../../../lat.md/crops.md) (Yield and harvest; Crop development), [`lat.md/scoring.md`](../../../lat.md/scoring.md).

