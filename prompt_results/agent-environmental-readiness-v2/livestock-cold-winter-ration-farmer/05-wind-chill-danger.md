# Stage 5 — Wind-chill danger

Do `coldStressIndex` and `stressIsDangerous` surface dangerous thresholds before losses?

## What works

- `coldStressIndex` (`src/farmbench/engine/livestock-depth.ts:289-296`) uses the NWS wind-chill formula and returns air temperature below the calm-wind cutoff, so calm cold days are not flagged as windy.
- `stressIsDangerous` (`livestock-depth.ts:299-305`) compares against `COLD_DANGER_WINDCHILL_C` for cold and `HEAT_DANGER_THI` for heat.
- The tick uses the pair to add a wind-chill health/mortality penalty above the dry-bulb band, reduced by shelter `coldFactor` (`src/farmbench/engine/livestock-tick.ts:244-252`).
- The observation view publishes `windChillC` and `coldDanger` (`src/farmbench/engine/observe-views.ts:2558-2569`).

## What is missing or weak

- `thermalBandsForDay`'s cold bands use raw `tMinC` at -15 / -20 °C (`src/farmbench/engine/livestock-ration.ts:1144-1149`) while the wind-chill penalty is a separate additive term in the tick. There is no single combined cold index, so two cold days with the same dry-bulb minimum but different wind produce band penalties plus an uncorrelated extra.
- The danger threshold is a fixed constant; the alert and the tick share it, which is good. Correction (enhancement pass): the *housing* leg does scale the base band penalty too - `mitigateThermalLoad` splits heat from cold and applies `coldFactor` to the whole cold leg, base -20 °C band included (`src/farmbench/engine/livestock-ration.ts:1080-1092`), after the tick adds wind chill (`src/farmbench/engine/livestock-tick.ts:236-260`).
- No forecast-based wind-chill warning with lead time was found in the inspected alert path.

## Evidence

- `src/farmbench/engine/livestock-depth.ts:289`, `:299`
- `src/farmbench/engine/livestock-tick.ts:244`
- `src/farmbench/engine/livestock-ration.ts:1144`
- `src/farmbench/engine/observe-views.ts:2558`
