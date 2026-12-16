# Stage 4 — Energy

Question: does `irrigationEnergyCostCents` charge the higher pumping cost once per delivered litre?

## What works

- **source-verified** `irrigationEnergyKwh` divides litres by `LITRES_PER_ML` at `energyKwhPerMl / pumpEfficiency` (efficiency clamped 0.05..1), and `irrigationEnergyCostCents` prices that at the electricity rate (default 12 c/kWh) in whole safe-integer cents. The cost is posted once per completed irrigation pass through the work-order settlement.
- **source-verified** the well's own `pumpEfficiency` and `energyKwhPerMl` are honoured when supplied.

## Gaps

- **source-verified** the function has no drought input at all: a drought that cuts well capacity to 75% does not change energy per litre. Physically a falling water table raises lift and lowers efficiency, so the prompt's "[Medium] drought discounts well capacity but never raises the pumping energy charged per delivered litre" is confirmed exactly.
- A pass split across days pays the same per litre as a single pass, so there is no extra cost for the longer pumping window a reduced well forces.

## Fix

- `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents`: accept drought severity and scale `energyKwhPerMl` (or efficiency) by e.g. `1 + 0.5 × severity`, sharing the factor with `wellCapacityMm`, and publish the factor in the result.
