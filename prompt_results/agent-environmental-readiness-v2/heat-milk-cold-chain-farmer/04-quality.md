# Stage 4 — Quality

Quality discounts and how dumped or warmed milk is scored.

## What works

- Grade and price come from one settlement multiplier: `milkGrade` and `milkComponentPricing` share `milkSettlementMultiplier` over calibrated fat/protein/SCC tables ([[src/farmbench/engine/dairy-operations.ts#milkGrade]], [[src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier]]).
- `milkOutletBlock` ([[src/farmbench/engine/dairy-operations.ts#milkOutletBlock]]) applies the same grade, SCC and warm-tank truth to the processor and every alternate outlet, ignoring caller grade/price overrides, so a warm load cannot gain a premium by changing buyer.
- High SCC and antibiotic screens reach the rejection path rather than a silent discount.

## What is broken or missing

- Warm-tank quality loss is only partly reflected: the graded dump share reduces payable multiplier in `milkOutletBlock` via `(1 - dumpShare)`, but the stored lot itself is not downgraded, so a later sale of that lot is priced on unchanged grade/SCC.
- The thermostat-lapse capacity factor and the day-to-day tank drift are not visible in the quality readout, so the agent cannot connect a warm tank back to the calibration action that would fix it.

## How to fix

Stamp the dump share / warm exposure onto the lot so settlement and the outlet gate agree, and publish the thermostat-lapse state next to the grade. See F-H2 and F-M3.
