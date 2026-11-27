# Stage 6: Tools

Status: **Tools exposed and reachable; caller prices rejected.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `convert_field_to_energy` (`:134`), `settle_energy_contracts` (`:205`), `sell_power_export` (`:245`) registered in `diversificationToolEntries` (`:92`), spread at `src/farmbench/tools/registry.ts:187`.
- Conversion takes technology/field/acres (`:143-171`), settlement takes no args (`:211`); export reports `ignoredArgs` for `priceCents`, `tariffCentsPerKwh`, `exportKwh` (`:254-258`). Verdict: **works**.
