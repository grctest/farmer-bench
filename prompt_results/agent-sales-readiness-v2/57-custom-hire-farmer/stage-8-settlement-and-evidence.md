# Stage 8: Settlement and evidence

Status: **Committed lens is wage-only, not a custom-work offer.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- Baseline lens 57 = `deltaCents 5000`, `metric cash`, `seed 3`; lane at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1408-1423` calls `record_ancillary_income` with `offFarmHours: 1` and `wageCentsPerHour` 10,000 vs 1,000 — no offer, no margin, no late liability.
- No seed-1 probe. Verdict: **partial proxy evidence**.
