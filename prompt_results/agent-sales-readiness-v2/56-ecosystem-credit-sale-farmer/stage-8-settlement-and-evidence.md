# Stage 8: Settlement and evidence

Status: **Committed lens is a shared proxy; no probe run.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- Baseline lens 56 = `deltaCents 60000`, `metric nav`, `seed 3`, hashes identical to lens 55; lane at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1400-1407` injects traceabilityCreditCents.
- No seed-1 probe. Verdict: **proxy evidence**.
