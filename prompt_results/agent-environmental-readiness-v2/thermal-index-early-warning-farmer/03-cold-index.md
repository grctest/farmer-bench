# Stage 3 - Cold index

## What works (source-verified)

- `coldStressIndex(tempC, windMps)` is the NWS wind-chill formula with a calm-wind guard returning the air temperature.
- `stressIsDangerous(index, 'cold')` compares with `COLD_DANGER_WINDCHILL_C` (-12 C), and the live livestock tick uses it (line 237) to add wind-chill health/mortality penalty, reduced by shelter relief.
- The observation publishes the same cold danger boolean.

## Gaps for an agent

- The danger threshold is a single -12 C for every species and age; calves, poultry and shorn sheep have very different tolerance (Medium).
- The index is computed from the day's tMin and wind once per tick; the danger readout is per herd but the weather is regional (no field/microclimate frost pocket applied to wind chill) (Low).

## Fix

Make the cold threshold species- and age-specific from the hardiness/welfare profiles and publish it beside the index.

## Verdict

**Functional**: the cold index is live and consequential.
