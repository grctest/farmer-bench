# Stage 3 — Planting steer

Do planting work orders shift flowering date so early or late heat exposure
changes the yield outcome?

## What is supposed to happen

`lat.md/crops.md` → "Planting timing and weather losses": planting date moves
the GDD clock, hence anthesis, hence whether heat lands on the sensitive window;
the timing curves price early/late sowing.

## What the code does

- Planting penalties: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`,
  `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`.
- `applyPlantCompletion` stamps `plantingDay`, `baseTempC`, `gddTarget`, and
  `plantingFitness`, which then drive `quarterlyCropGdd`.
- Flowering heat uses the resulting stage (`agronomy.ts:1780-1822`).

## What works

- Planting date propagates to anthesis through GDD, and both the date penalty
  and the heat factor settle into quality, so a steer can change the outcome in
  principle.
- The agent gets `predictedFloweringDayFor` to compare candidate dates.

## Gaps for an AI agent

- The predicted flowering date is advisory at a constant GDD rate, so the
  steer is based on an estimate that ignores the forecast; the agent cannot see
  the *heat-window overlap* for a candidate planting date before committing.
- No tool simulates "plant on day D → flowering on day F → heat exposure" for
  alternative D; the agent must reason from raw weather.

## Fix direction

- Add a read-only planning tool that projects anthesis and heat exposure for a
  candidate planting date using the forecast and the crop's stage fractions.
