# Stage 5 - Colony impact: do uncontrolled mites hurt the colony?

Verdict: **WORKS**.

## Evidence

- Above the 50% damage gate, health loses 0.5 per tick; at or below it health
  recovers 1 per tick (`bees.ts` 74-75, 442-456;
  `bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD = 0.5`).
- Health feeds honey gain (`updateColony` multiplies by `healthPct / 100`,
  428-457) and hive value (`bees.ts` 1543-1549).
- Mite load adds `0.25 * miteShare` to the winter-loss fraction
  (`calibrated-livestock.ts` 466-469), and a colony can die over winter from
  that roll (`bees.ts` 1575-1636).
- A queenless colony also loses population (`bees.ts` 1191-1192), so mites and
  queen failure compound.

## What is broken for an agent

- The health feedback in `updateColony` uses `max(MITE_GROWTH_HEALTH_FLOOR,
  1 - health/100)`, so mite growth accelerates as health falls - a correct
  feedback loop - but the agent is never shown the projected health or mite
  trajectory (`predictedThresholdDay` is null, F39-03).

## Fix

- Publish a bounded projection (days to damage gate and days to winter-loss
  threshold) from the current growth rate.
