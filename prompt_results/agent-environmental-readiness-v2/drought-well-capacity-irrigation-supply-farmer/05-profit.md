# Stage 5 — Profit

Question: does a fixed-seed drought year show a real yield and cash penalty versus a non-drought counterfactual?

## What works

- **source-verified** refused irrigation leaves the crop on rainfall + stored soil water, and the ET-deficit path (`WATER_STRESS_KY`, `etDeficitYieldFactor`) prices that into biological yield; the drought also raises `et0` 1.5× and cuts well capacity, so the penalty is real and double-sided.
- **source-verified** the drought outlet block lowers sale grades and the drought advisory is published, so the effect reaches cash as well as yield.
- **source-verified** pumping saves cash when irrigation is refused (no energy charge for water not delivered).

## Gaps

- **committed-artifact** no paired lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  droughted well arm with a non-drought arm on the same seed. The prompt's "real yield and cash
  penalty" is inferred from code paths.
- A drought event is probabilistic; a fixed seed may have none, so the counterfactual needs an armed drought.
- The energy cost actually *falls* under refusal (less water pumped), partially offsetting the yield loss in cash - the net direction is exactly what an unpaired audit cannot determine.

## Fix

- Add a `well_drought`/`well_normal` lens with an armed drought, a multi-week horizon and a NAV metric; publish yield, pumped kWh, energy cents and refusal counts.
