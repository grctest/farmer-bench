# Stage 7: Settlement ticket

Status: **Hay posts cash; no phantom seed/byproduct revenue.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `sell_forage` returns `revenueCents` from `sellSpotLot` (`src/farmbench/tools/registry/markets.ts:624-646`) and debits the named lot.
- `byproductSaleGate` is called in `src/farmbench/engine/market-system.ts:1118`, `src/farmbench/tools/registry/market-channels.ts:345` and `src/farmbench/tools/registry/markets-specialty.ts:940`. Verdict: **works**.
