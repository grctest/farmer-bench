# Stage 6 - Hazards

## What works (source-verified)

- Thermal bands add health penalties and mortality (heat and cold), and the
  condition score drifts with water/feed/disease stress
  (`conditionDrift`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`).
- Heat danger flags appear on the herd readout and in `HerdDetailView`
  (heat danger is part of the detail projection), and the wellbeing/safety
  systems extend heat hazards to workers (`HEAT_STRESS_TEMP_C` 32 C, 8% per
  degree in `safety-system.ts#heatInjuryFactor`).
- `livestock-depth.ts#HEAT_DANGER_THI` (80) aligns the advisory warning band
  with the tick's own bands.

## Gaps for an agent

- Warnings are banded text, not a numeric forecast: no tool says "heat load will exceed danger in N days" using the 7-day forecast (Medium decision-support gap).
- Heat-related mortality is settled inside the Night pass without a heat-specific notice separate from generic mortality (Low).

## Verdict

**Functional**: heat hazards mutate health, condition and head count.
