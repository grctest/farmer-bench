# Stage 6: Digestate

Status: **Application debits lot and changes soil nitrogen.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:1092-1201`: requires digester (`:1097-1103`), field (`:1104-1109`), no same-day repeat (`:1110-1124`), real lot (`:1125-1135`); consumes inventory (`:1136-1148`), posts fertilizer/inventory (`:1149-1168`), changes soil and residue (`:1169-1177`).
- Live caller `src/farmbench/tools/registry/diversification.ts:456`. Verdict: **works**.
