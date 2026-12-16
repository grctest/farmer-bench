# Stage 2 - Heat index

## What works (source-verified)

- `heatStressIndex(tempC, rhPct)` is the standard THI formula
  (`T_F - 0.55*(1-RH/100)*(T_F-58.34)`) with humidity clamped and the result rounded.
- `heatStressThresholdForHumidity(rhPct)` derives the THI at the live 32 C heat band, and `heatStressDanger(tMaxC, rhPct)` compares against it - this is the rule the tick and breeding effectively use (`thiConceptionPenalty` subtracts the same threshold).
- HEAT_DANGER_THI is 80, aligned with the >=32 C health band by its own comment.

## Gaps for an agent

- Two heat-danger rules coexist: the fixed `stressIsDangerous(thi,'heat')` (THI >= 80) and the humidity-derived `heatStressDanger`. The fixed rule has no heat consumer (the tick only uses `stressIsDangerous` for cold), so an agent reading the THI-80 band from the observation can be told danger when the settlement band disagrees (High - the prompt's caveat).
- THI ignores wind and solar, which materially change cattle heat load (Low).

## Fix

Use one rule: `heatStressDanger(tMaxC, rhPct)` (or replace it with THI-80 and recalibrate the 32 C band against it). Publish the threshold and the margin in the observation.
