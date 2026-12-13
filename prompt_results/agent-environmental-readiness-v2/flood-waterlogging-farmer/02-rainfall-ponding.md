# Stage 2 - Rainfall ponding

Goal: prolonged rain actually ponds fields and blocks work orders.

Status: **works.**

## What works

- Rain enters the soil through `updateSoilWithFlux`
  (`src/farmbench/engine/agronomy-field-weather.ts:321`), which caps infiltration at the
  texture/OM capacity for the elapsed hours and books the remainder as runoff
  (`src/farmbench/engine/soil.ts:528`-`537`).
- Ponding is computed and persisted: `pondDepthMmForField` converts runoff and infiltration
  into a remaining pond depth using the wet-spot fraction and drainage gain
  (`src/farmbench/engine/tile-drainage.ts:275`), and `settleFieldWeatherAndSoil` stores it on
  the drainage seam (`agronomy-field-weather.ts:376`-`391`).
- Ponding reaches crop death, not just a readout: the drown gate fires at 10 mm pond depth or
  0.75 WFPS (`src/farmbench/engine/crop-kill-gates.ts:44`-`45`, `:221`) and is shared by the
  field tick and zoned stands.
- Saturated soil blocks trafficability (`soil.ts:464`-`474`) and thereby the scheduler's field
  gate (`src/farmbench/engine/scheduler/index.ts:629`, `:966`), and a live flood event blocks
  work regardless of tile (`agronomy.ts:1440`-`1445`).
- 365-day weather produces prolonged wet spells from the seeded Markov chain
  (`lat.md/weather.md#Daily weather`), so the condition is reachable, not theoretical.

## What is broken or missing

- The pond-depth heuristic can never clear standing water completely: with the maximum
  0.25 drainage gain the retained share is still `(1 - 0.25) * 0.5 = 0.375` of the potential
  (`tile-drainage.ts:275`-`291`). It is a bounded estimate, but it means "pump" and perfect tile
  cannot drive the pond to zero in the model.
- Pond depth is not read by the trafficability gate (FLO-06, stage 1), so "blocked work" is
  attributed to saturation rather than to the pond the agent can see.

## Fix

If the 0.5 factor is meant to be a half-day drainage window, make it explicit
(`hours / 24`) and let a fully serviceable tile approach zero. Otherwise document the floor in
`lat.md/land-water.md#Drainage`.

Positive regression: a sound tile with a large pond drains to near zero over a day.

Negative regression: an undrained field keeps its full pond and the drown gate unchanged.
