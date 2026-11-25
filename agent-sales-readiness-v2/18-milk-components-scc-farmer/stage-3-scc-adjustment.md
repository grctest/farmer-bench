# Stage 3 — SCC adjustment

The headline suspected seam — `sccPriceAdjustmentCentsPerCwt` computed but never read — is fixed in current source. The adjustment is wired into the settlement multiplier. What remains is calibration/reachability: the calibrated rejection tier is pre-empted by the 400k sale dump gate.

## What works

- `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:191-222`) is called at `dairy-operations.ts:513` inside `milkSettlementMultiplier`, with the herd SCC converted from thousands/mL to cells/mL (`:513-517`). [[lat.md/livestock#Dairy and processing]]
- `milkSettlementMultiplier` applies the returned `adjustmentCentsPerCwt` as `sccDiscount` (`:518-523`) and multiplies it with the component multiplier into `netMultiplier` (`:524`), with `rejected` forcing the net multiplier to 0 (`:524`).
- Tiers are published in `CALIBRATED_DAIRY` (`calibrated-livestock.ts:130-135`): premium ≤100k (+40¢/cwt), penalty 350–500k (−75¢/cwt), rejection ≥750k or positive antibiotic screen (`:203-222`). `milkSccDiscountFactor` (`dairy-operations.ts:441`) has a live caller at `livestock-depth.ts:320`.

## What is broken or missing for an AI agent

- The sale handler dumps milk when herd SCC > 400 (`registry-livestock-sales.ts:521,539-547`, `sccLimit: 400` at `:534`); since herd SCC is in thousands/mL, this blocks >400k. The 400–500k penalty sub-band and the entire ≥750k rejection tier can never reach a payable amount (F-03).
- The premium tier (≤100k) is reached automatically after nightly SCC decay, so an agent that does nothing may collect the premium without an explicit herd-health decision.
- `milkSettlementMultiplier` takes `antibioticScreenPositive` but the sale path does not pass it (`registry-livestock-sales.ts:691-697`), so the screen-rejection branch is unexercised at sale.

## How to fix

Align the sale dump threshold with the calibrated rejection band (e.g. dump at ≥750k, price a steep penalty in 350–750k), and pass the antibiotic-screen state through `milkComponentPricing`.

## Evidence

- `src/farmbench/engine/calibrated-livestock.ts:119-135,191-222`; `dairy-operations.ts:487-525`; `tools/livestock/registry-livestock-sales.ts:521-547,691-697`.
- Caller chain: `sellLivestockProduct → milkComponentPricing → milkSettlementMultiplier → sccPriceAdjustmentCentsPerCwt → milkSettlementValueCents → cash`.
- Probe unavailable (F-08). [[lat.md/livestock#Dairy and processing]]
