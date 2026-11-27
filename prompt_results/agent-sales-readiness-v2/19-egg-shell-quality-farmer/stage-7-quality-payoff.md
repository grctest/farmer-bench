# Stage 7 — Quality payoff

Check: Under `--seed 1`, compare broken and intact shells; the revenue gap must be real.

## What works

Source-verified: shell 60% gives `eggShellQualityMultiplier` 0.6 vs 96% gives 0.96 (`registry-livestock-sales.ts:213-230`), both multiplied into `baseRevenueCents` (`:975-982`) and posted to cash (`:1159-1201`), a ~37.5% revenue difference before other factors. Housing adds 1.12 vs 1.0 (`:240-254`).

## What is broken or missing for an AI agent

No seed-1 runtime comparison was executed, so no cash figure is claimed. Egg lots can be repriced by current flock shell quality rather than their own collection-time quality (see Stage 2).

## How to fix

Freeze shell quality per lot and add a seed-1 broken-vs-intact counterfactual with named receipt lines.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
