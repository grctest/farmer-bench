# Stage 6: Expiry

Status: **Night sweep expires records and auto-posts.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/ecosystem-markets.ts:449-469` expires by term; `:477-540` auto-pays and emits ECOSYSTEM_CREDITS_SETTLED (`:518-526`); caller `src/farmbench/engine/compliance.ts:250`.
- Parallel at `src/farmbench/engine/financial-lifecycle.ts:242-296`. Verdict: **works**.
