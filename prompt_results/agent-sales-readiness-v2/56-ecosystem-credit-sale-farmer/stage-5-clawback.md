# Stage 5: Clawback

Status: **Cancellation debits fines/cash and hits standing.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/ecosystem-markets.ts:586-625` 2x permanence breach, reversal%; `:412-430` cancel.
- Live caller `src/farmbench/tools/registry/programs.ts:940-1010`: fines debit/cash credit (`:960-985`) and processor standing hit (`:986-994`). Verdict: **works**.
