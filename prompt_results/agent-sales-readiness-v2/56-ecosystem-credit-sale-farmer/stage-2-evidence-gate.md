# Stage 2: Evidence gate

Status: **State-backed verification rejects unsubstantiated evidence.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/ecosystem-markets.ts:247-284` rejects failed practice/evidence; `:300-329` one issuance per year; `:336-388` requires evidence resolving to a real field and filed operations.
- Live caller `src/farmbench/tools/registry/advanced-systems.ts:1557`. Verdict: **works**.
