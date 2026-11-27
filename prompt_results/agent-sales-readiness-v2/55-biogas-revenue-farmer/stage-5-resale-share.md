# Stage 5: Resale share

Status: **`DIVERSIFIED_RESALE_SHARE` sets structure resale and NAV.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `DIVERSIFIED_RESALE_SHARE=0.6` (`src/farmbench/engine/diversified-enterprises.ts:264`) consumed by `digesterNavDeltaCents` (`:899-905`), digester structure (`:981`) and energy structure (`:671`).
- `byproductSaleGate` (`:299-322`) refuses digestate/seed with live callers at `src/farmbench/engine/market-system.ts:1118`, `src/farmbench/tools/registry/market-channels.ts:345`, `src/farmbench/tools/registry/markets-specialty.ts:940`. Verdict: **works**.
