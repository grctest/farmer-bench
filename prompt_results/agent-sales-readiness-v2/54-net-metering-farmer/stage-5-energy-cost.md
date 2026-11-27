# Stage 5: Energy cost

Status: **Pumping energy is a real utilities/cash debit.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/water-rights.ts:518-530` prices pumped Ml; caller `:1237-1242`.
- Posting `:1359-1375`: utilities debit, cash credit, finance.cashCents reduced. Verdict: **works**.
