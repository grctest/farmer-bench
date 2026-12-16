# Stage 2 - Thermal band detection

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` returns tMax/tMin
  plus thermal mortality and health penalty for the day's weather; the Night
  tick consumes them (`livestock-tick.ts` line 228).
- `heatIntakeFactor` slides intake from 32 C (0.95) to 38 C (0.7) - the
  `HEAT_BANDS` onset/floor - with additional humidity, ventilation, density and
  water terms from persisted state (`HeatIntakeInput`), never bare caller args.
- `heatStressThresholdForHumidity`/`heatStressIndex` provide the THI basis used
  by the breeding path.
- Cold is symmetric: `coldStressIndex`, `shelterThermalRelief(...).coldFactor`
  and a bounded added penalty.

## Gaps for an agent

- The band thresholds (32/38 C, damped by humidity) are code constants not
  published in the field/herd readout; the agent sees only danger/warn labels
  (Low).
- Two heat-stress bases (tMax linear bands vs THI) coexist for the same animal
  (Medium, shared with stage 5).

## Verdict

**Functional**: bands are computed every day and feed the tick.
