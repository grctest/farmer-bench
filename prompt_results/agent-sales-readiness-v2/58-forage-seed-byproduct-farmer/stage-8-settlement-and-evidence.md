# Stage 8: Settlement and evidence

Status: **Committed lens uses injected lot value/grade, not RFV.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- Baseline lens 58 = `deltaCents 55910`, `metric cash`, `seed 3`; `saleLens` at `src/farmbench/runner/lifecycle-drivers-environmental.ts:1425-1434` patches lot `valueCents` 120,000 vs 25,000 and grade A vs processing, then calls `sell_forage`.
- No seed-1 probe. Verdict: **real tool lane, but no RFV-test evidence**.
