# Stage 6 — Harvest settlement

**Verdict: Functional.** The water-stress yield factor flows through nightly crop quality into biological yield, harvested bushels, lot value, cash and NAV; it is not a notice-only multiplier.

## Design intent

`lat.md/crops.md#Yield and harvest` states biological yield derives from `yieldPotentialPerAcre × cumulativeQuality` at settlement, and `harvestedYield` applies harvest efficiency/delay; the persona needs realized bushels to reward moisture-aware decisions.

## Traced caller chain

`etWaterQualityFactor` → `advanceFieldCrop({waterQuality})` (`agronomy.ts:1502-1507`) → `phenology.ts#advanceCropStandTick:633-669` (daily + cumulative quality) → `crop-completion.ts#...:1339-1345` (`biologicalYield = potential × cumulativeQuality`; `harvestedYieldPerAcre = biological × quantityFactor`) → `harvestToInventory:2203-2253` → sale → `scoring.ts#scoreFarmRun`.

## What works (source-verified)

- `dailyQualityProduct` uses a positive power weighting (`value ** sensitivity`) with weights summing to 1 (`phenology.ts:673-711`, `CROP_STRESS_WEIGHTS:725-747`), so a low water quality cannot be averaged away.
- `seasonQualityIndex` (`:876-909`) carries the season's daily water stress into the value stored on the lot (`crop-completion.ts:2245-2249`).
- `etDeficitFactor` telemetry is observable (Stage 1) and the same value is used in settlement, so agent perception and cash agree.

## What is broken / missing for an AI agent (source-verified)

- `[runtime-probed]` Because no drought event fires on seed `"1"`, the realized deficit comes only from baseline ET0/soil moisture; the counterfactual that would prove "stage-weighted drought cut bushels" is missing.
- `waterStressFactor` remains an unused advisory helper (`yield.ts:89-94`); an agent that reads docs without the explicit caveat could mistake it for the live multiplier.
- Biological yield at harvest uses `yieldPotentialPerAcre × cumulativeQuality`, not the incremental nightly accumulator (`lat.md/crops.md#Yield and harvest`), so an agent cannot reconstruct realized bushels from observed daily quality without the catalog potential.

## How to fix

Add an observability field `realizedWaterStressYieldFactor` derived from the same Ky path and a harvest report breakdown (Stage 4 fix). Keep `waterStressFactor` clearly advisory in docs and tool descriptions. Add the flowering-vs-vegetative drought counterfactual at settlement.
