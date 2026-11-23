# Stage 2 — Seeded cell delta

## Question

Drive `cellDelta` twice at the same `--seed 1` and day; are the precip/temp/hail deltas identical, and does the seeded value become usable per-cell weather input?

## Intended contract (docs)

`lat.md/weather.md#Field weather` says fields see local variation (hail swaths, drift exposure, per-cell weather inputs). `src/farmbench/engine/spatial/weather-field.ts:5-9` specifies draws from the `weather` stream keyed by `(seed, day, grid/field/chunk/<chunk>, cellSalt)` so worker count and scheduling cannot change a cell's weather. `lat.md/simulation.md#Determinism` requires seed-addressed draws for bit-identical replay.

## What works

- `src/farmbench/engine/spatial/weather-field.ts#cellDelta:96-133` implements temperature noise in ±0.5 °C (`:109-110`), precip factor in [0.9, 1.1] (`:111-112`), a linear hail falloff (`:113-119`) and a downwind drift mask (`:120-131`), all from `uniform(seed, 'weather', day, phase, salt)`.
- Probe `s03-cell-symbols.ts` (realism grid, day 100, cell 23, morning): two calls returned byte-identical deltas `{"tempDeltaC":-0.06935957210050825,"precipFactor":1.0114417147388177,"hailSwath01":0,"driftExposure01":0}`; `DETERMINISM same seed/day/cell identical true`.
- Phase addressing is live: the same cell in `afternoon` has `tempDeltaC -0.4417` instead of `-0.0694`, matching the four-phase clock in `lat.md/simulation.md#Phase clock`.
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs:140-155` converts the delta into usable inputs: probe hot/cold cases produced `precipMm 22 / 18` and `tMinC 10.5 / 9.5`, so both precip and temp deltas are carried forward.
- Whole-run determinism also holds: `s03-determinism.ts` ran two independent `--seed 1` realism sessions to day 21 and got identical `checksum 9af15619` and `moistureMm 116.52830538808564`.

## What is broken or missing for an AI agent

- Determinism is real but **not observable**: no tool publishes a cell's delta. `get_grid_status` exposes geometry, moisture and checksum only (`src/farmbench/tools/registry/observability.ts#liveGridSummary:412-447`).
- The drift component of the delta is dead data (finding F3): probe found `40/1000` cells with positive `driftExposure01`, but no consumer in `src/`.
- The temp component is carried into `cellWeatherInputs` but neutralized downstream (finding F2): hot/cold inputs yield the same `qDay`.

## Fix

1. Publish a bounded per-cell weather sample (e.g. one chunk/page) through `get_grid_status` so an agent can verify the seed/day/phase addressing.
2. Consume `driftExposure01` in a real outcome (F3) and give `tempDeltaC` a real thermal-quality effect (F2).

## Evidence citations

`src/farmbench/engine/spatial/weather-field.ts#cellDelta:96`, `#cellWeatherInputs:140`, `#hailSwathForDay:64`, `#DRIFT_EXPOSURE_FACTOR:32`; `src/farmbench/engine/spatial/grid-tick.ts:429-444`; probes `s03-cell-symbols.ts`, `s03-determinism.ts`. Findings F2/F3 in [findings-and-fixes.md](findings-and-fixes.md).
