# Stage 2 — Yield and protein setup

Check: Trace `yieldPotential` and nitrogen supply into the season's quality outlook.

## What works

`yieldPotential` (`src/farmbench/engine/yield.ts:17-25`) multiplies seed quality and yield factors; `yieldWithDailyQuality` (`:27-32`) applies accumulated daily quality. `crop-completion.ts:947` calls `yieldPotential` for the stand, and `:1009-1032` persists `yieldPotentialPerAcre` on the harvest report. [[lat.md/nutrient-herd-detail#Uptake shapes]]

## What is broken or missing for an AI agent

The cited helper is not quality-calibrated in one step: quality is a separate multiplier, so an agent reading only `yieldPotential` sees no band effect. No "--seed 1" season was run to compare a nitrogen program's protein outcome.

## How to fix

Document the two-step yield/quality chain explicitly and publish a `projectedProteinPct` field from `field.proteinInputs` at planning time.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
