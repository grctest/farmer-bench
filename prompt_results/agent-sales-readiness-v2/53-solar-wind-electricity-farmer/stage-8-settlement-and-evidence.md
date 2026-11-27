# Stage 8: Settlement and evidence

Status: **Committed lens is an injected proxy; no probe run.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- Baseline lens 53 = `deltaCents 1320000`, `metric nav`, `seed 3`; lane is `powerLens(... availabilityFactor, 1, 0.5 ...)` at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1381-1387`.
- `power.availabilityFactor` has no engine producer; only `src/farmbench/engine/scoring.ts:450-452` consumes it. Verdict: **proxy evidence**, no seed-1 probe.
