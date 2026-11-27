# Stage 2 — Shell quality

Check: Trace `eggShellQualityMultiplier`; does it change the payable egg price?

## What works

`eggShellQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:213-230`) averages laying-batch `shellQualityPct` weighted by bird count, clamped 0.5-1. It is called at `:512-513` for `productId === 'eggs'` and folded into `productQualityMultiplier` at `:530-538`, which multiplies `baseRevenueCents` at `:975-982`; the result is posted to cash/receivables at `:1159-1201`. [[lat.md/livestock#Poultry lifecycle and hatchery]]

## What is broken or missing for an AI agent

The multiplier is derived from laying batches, not from an egg inventory lot's own grade label, so a lot produced before a molt can be repriced by today's flock. The sale receipt reports `eggShellQualityMultiplier` (`:1249`) but not the pre-sale value.

## How to fix

Freeze shell quality on the egg lot at collection (as milk components are frozen) and price from the lot, with the live flock value as a cross-check.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
