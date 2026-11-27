# Stage 8: Settlement and evidence

Status: **Committed lens is a priced proxy; no seed-1 or second-seed probe.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- Baseline lens 59 = `deltaCents 7947`, `metric cash`, `seed 3`, `proxy: true`; lane at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1465-1471` is a proxy sale, not a florist-direct bunch sale.
- No runtime probe; no second seed. Verdict: **proxy evidence**.
