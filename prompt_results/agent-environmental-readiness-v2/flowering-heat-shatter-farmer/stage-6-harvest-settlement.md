# Stage 6 — Harvest settlement

**Verdict: Functional.** Heat and shatter factors flow into real harvested bushels, lot quality, cash and NAV; neither is a cosmetic label.

## Design intent

`lat.md/crops.md#Yield and harvest` states biological yield derives from `yieldPotentialPerAcre × cumulativeQuality` and `harvestedYield` applies stress factors; the persona needs cash consequences.

## Traced caller chain

`agronomy.ts:1511-1515` (thermal quality × floweringHeatFactor) → `phenology.ts#advanceCropStandTick:633-669` (cumulative quality) → `crop-completion.ts:1339-1345` (biological/harvested yield) and `:1647-1666` (shatter) → `harvestToInventory:2203-2253` → sale → `scoring.ts#scoreFarmRun`.

## What works (source-verified)

- `settledValueFactor` multiplies quality, grading, contract, disease, forage, frost, sprout and pollination factors (`crop-completion.ts:2160-2171`), and the harvested quantity is reduced by the calibrated shatter factor (`:2210-2215`).
- `harvestReport` records `biologicalYieldPerAcre`, `harvestedYieldPerAcre`, `cumulativeDailyQuality` and quality history (`:2250-2256`), so a post-hoc trace from heat/shatter to bushels is possible.
- Sale path settles the explicitly graded lot (`lat.md/events-markets#Markets and prices`), so quality downgrades reach price.

## What is broken / missing for an AI agent (source-verified / runtime)

- `[runtime-probed]` On all three shipped seeds the flowering-heat term is exactly 1 for the main grains (Stage 4), so the heat side contributes zero variance to realized bushels in the reference year; only shatter can vary, and only via delay/moisture.
- No `heatYieldFactor`/`shatterFactor` breakdown is published in `FieldObservation` or the harvest report, so an agent cannot attribute a yield difference to this lens without re-deriving it.
- `floweringHeatFactor` remains uncalled (Stage 4), leaving two published curves where one is authoritative.

## How to fix

Publish `floweringHeatYieldFactor` and `calibratedShatterFactor` in the harvest report and observation; make the heat curve reachable so the breakdown is non-trivial; collapse the duplicate curve.
