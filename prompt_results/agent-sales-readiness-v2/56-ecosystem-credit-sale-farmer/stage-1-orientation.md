# Stage 1: Orientation

Status: **Records listed but payment quote and evidence count hard-coded 0.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/observe.ts:1579-1590` declares real fields; `src/farmbench/engine/observe-views.ts:1063-1081` writes literal `settlementQuoteCents: 0`, `evidenceLogged: 0`.
- `src/farmbench/engine/ecosystem-markets.ts:277-280,324-327` produces non-zero quotes. Verdict: **broken orientation** (F-01).
