# Stage 3 — SCC adjustment

Check: Find live callers of `sccPriceAdjustmentCentsPerCwt`; does an SCC tier change cash?

## What works

`sccPriceAdjustmentCentsPerCwt` (`src/farmbench/engine/calibrated-livestock.ts:204`) is called at `dairy-operations.ts:640-650`; the result becomes `sccDiscount` and multiplies `netMultiplier` (`:654`). That multiplier is applied to cash in `registry-livestock-sales.ts:986-990`, and a positive antibiotic screen yields `rejected` and a `ANTIBIOTIC_SCREEN_POSITIVE` sale refusal (`:954-963`). [[lat.md/livestock#Dairy and processing]]

## What is broken or missing for an AI agent

There is no separate exported "SCC tier" helper; tiers are expressed as calibrated cents/cwt. A doc expecting a tier -> multiplier table would be stale. No seed-1 cash delta was measured.

## How to fix

Document `sccPriceAdjustmentCentsPerCwt` as the SCC authority and add a tier label to observation without creating a second price table.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
