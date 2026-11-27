# Stage 3: Standing premium

Status: **Standing-scaled engine quote is what settles.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `directPremiumPct` / `directSalePriceCents` (`src/farmbench/engine/direct-channels.ts:92-112`) called at `src/farmbench/tools/registry/market-channels.ts:928-944`; `settledLotPriceCents` (`:933-944`) applies grade/counterparty terms.
- `channelPremiumPct` (`:769,930`) normalizes catalog premium; live callers confirmed. Verdict: **works**.
