# Stage 7: Caller price

Status: **Caller price/tariff/kWh ignored; tariff is a hard-coded fallback.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/tools/registry/diversification.ts:254-258,318-322` report ignoredArgs; nothing is read into settlement.
- `src/farmbench/engine/power-system.ts:441-461` derives from state, but tool passes no catalog prices (`:253`), so `catalogPowerPrices` (`:60-77`) falls back to 8c literals (`:48-51`) vs 12c catalog. Verdict: **caller price rejected**, tariff authority defective (F-01).
