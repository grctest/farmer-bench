# Stage 2 — Component pricing

Check: Trace `milkComponentPricing`; do butterfat and protein units actually change the payable amount?

## What works

Yes. `milkComponentPricing` (`src/farmbench/engine/dairy-operations.ts:727-...`) calls `milkSettlementMultiplier` (`:747-754`), which computes `componentMultiplier` from protein and butterfat price adjustments (`:632-639`) and returns `netMultiplier` (`:651-656`). The public sale applies it: `registry-livestock-sales.ts:947-953` prices components, `:986-990` calls `milkSettlementValueCents(baseRevenue, netMultiplier)` (`dairy-operations.ts:674-682`), and cash is posted at `:1159-1212`. [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

`milkSettlementValueCents` multiplies a catalog-base-derived amount, not a component-unit line item on the receipt, so an agent cannot see separate fat/protein cents unless it recomputes `proteinPriceAdjustmentCentsPerCwt` and `butterfatPriceAdjustmentCentsPerCwt`.

## How to fix

Publish `componentMultiplier`, `fatAdjustmentCentsPerCwt` and `proteinAdjustmentCentsPerCwt` in the sale receipt.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
