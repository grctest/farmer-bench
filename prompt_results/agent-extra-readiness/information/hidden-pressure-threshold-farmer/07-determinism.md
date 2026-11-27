# Stage 7 — Determinism

## Question

Does `--seed 1` reproduce the same pressure and treatment decisions?

## Intended contract

`lat.md/design-decisions.md#Determinism first`: every stochastic path is seed-addressed through isolated streams.

## Evidence

- **Source-verified:** pressure/observation draw from `uniform(seed,'wildlife',day,phase,index)` (`wildlife.ts#wildlifePressure:197-225`, `#wildlifeObservation:227-260`), phase coordinate includes field id (`recordWildlifeObservation:693`).
- **Runtime-probed:** two identical engine builds for seed 1 produced identical hidden truth and identical noisy observations; seed 2 produced different values. Repeated `scout_wildlife` on the same dispatcher day returned identical values (`out-wild.json`: `repeatSameDay.identical:true`). Two seed-1 dispatcher builds reached the same clock `{yearIndex:0,day:98,phase:'morning',ticks:404}`.

## Verdict

**Works.** Determinism holds in both engine-level and dispatcher probes. No finding at this stage.
