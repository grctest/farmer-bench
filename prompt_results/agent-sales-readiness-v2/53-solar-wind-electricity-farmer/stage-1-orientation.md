# Stage 1: Orientation

Status: **Energy counts, weather and status observable; native contract-term slice thin.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/observe.ts:1907-1908` publishes `weather.solarMj` and `windMs`; `src/farmbench/engine/observe-views.ts:2556-2559` publishes energy-site/digester counts.
- `src/farmbench/tools/registry/diversification.ts:488` `get_enterprise_status` reports economics (`:521`), payback and decommission (`:610-611`).
- Verdict: **works** for a tool-using agent; thin for pure observation. Docs: lat.md/enterprise-economics#Diversified enterprises, lat.md/weather#Daily weather.
