# Stage 1: Orientation

Status: **Power state, outage flags and export credit quote observable.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/observe-views.ts:1512-1565` publishes power seam; `:1052-1060` publishes `energyExport` with meter kWh, tariff, credit, enabling tool.
- `src/farmbench/engine/observe.ts:1570-1577` declares the slice; `get_power_status` at `src/farmbench/tools/registry/operations.ts:1028`. Verdict: **works**.
