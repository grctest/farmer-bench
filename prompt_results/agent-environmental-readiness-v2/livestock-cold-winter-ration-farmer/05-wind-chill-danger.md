# Stage 5 - Wind-chill danger

## What works (source-verified)

- `src/farmbench/engine/livestock-depth.ts#coldStressIndex(tempC, windMps)` is the standard North American wind-chill formula (calm returns the raw temperature), and `#stressIsDangerous(index, 'cold')` compares it with `COLD_DANGER_WINDCHILL_C` (-12 C), the same threshold as `COLD_DANGER_WINDCHILL_C` in the herd detail bands.
- The Night tick computes wind chill from tMin and wind, and shelter relief cuts the added penalty (`livestock-tick.ts` lines 232-243), so the warning and the loss share one basis.
- The readout surfaces the danger band through the herd detail/heat-cold warnings.

## Gaps for an agent

- The numeric wind-chill index is not published; only the band (Low).
- The shelter relief is a fixed constant per shelter kind (see the heat audit M2).

## Verdict

**Functional**: dangerous wind-chill really adds health/mortality penalty.
