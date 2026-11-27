# Stage 3: Conversion

Status: **Real capital debit, structure, field seam and decommission payable.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:559-708` refuses cropped/already-converted fields (`:571-580`), charges capital (`:585-615`), records decommission payable (`:616-632`), writes `field.energyUse` (`:648-656`) and persists structure + site (`:663-685`).
- Live caller `src/farmbench/tools/registry/diversification.ts:179` in `convert_field_to_energy` (order 131, `:134`). Verdict: **works**.
