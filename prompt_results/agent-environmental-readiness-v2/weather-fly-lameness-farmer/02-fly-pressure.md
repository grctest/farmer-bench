# Stage 2 — Fly pressure

`programmePenalties`, hot months, fly-strike.

## What works

- Fly season is weather-driven: `isFlySeason(weather.tMaxC)` and `flyWindowId(yearIndex, tMaxC)` gate the pressure, and [[src/farmbench/engine/livestock-husbandry.ts#FLY_SEASON_MIN_TEMP_C]] (27 C) is the published onset ([[livestock-systems#Welfare and husbandry]]).
- `programmePenalties` ([[src/farmbench/engine/livestock-husbandry.ts#programmePenalties]]) adds a species welfare-band health penalty and a mortality rate when fly control is stale, and a fresh `flyControlDay` within [[src/farmbench/engine/livestock-husbandry.ts#FLY_WINDOW_DAYS]] clears it.
- A shorn sheep reduces the fly-strike penalty (0.15 instead of the band) and zeroes fly mortality.

## What is broken or missing

- The fly leg is gated on `programmeActive`, but the wet-month leg is not (see stage 3), so the penalty model is inconsistent about what "active programme" means.
- The unmanaged-fly-season fallback ([[src/farmbench/engine/livestock-husbandry.ts#herdDiscipline]]) reuses `programmePenalties` with made-up inputs, so the same notice text fires whether or not a programme exists, making the cause ambiguous to the agent.

## How to fix

Gate every chronic leg on one `programmeActive` predicate (or document why not), and name the enabling tool per notice. See F-H1.
