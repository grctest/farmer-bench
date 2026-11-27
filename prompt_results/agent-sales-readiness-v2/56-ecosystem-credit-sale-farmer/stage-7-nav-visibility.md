# Stage 7: NAV visibility

Status: **A scored `ecosystemCredits` bucket exists and reconciles.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/ecosystem-markets.ts:391-409` values verified unsettled records; `src/farmbench/engine/scoring.ts:150-165,676-698,721-722,1041` consumes, totals, serializes and reconciles; `src/farmbench/runner/results.ts:94` declares the optional field.
- Verdict: **works**; prompt premise stale.
