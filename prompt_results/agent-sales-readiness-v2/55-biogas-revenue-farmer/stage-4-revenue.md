# Stage 4: Revenue

Status: **Flat annual cash posted once per year.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:999-1089`: once-year guard (`:1012-1014`), cash/other_income posting (`:1018-1034`), coproduct credit (`:1035-1051`), stamp (`:1080-1086`).
- Live caller `src/farmbench/tools/registry/diversification.ts:394`. Flat by published `BIOGAS_REVENUE_IS_FLAT=true` (`:296`). Verdict: **works**.
