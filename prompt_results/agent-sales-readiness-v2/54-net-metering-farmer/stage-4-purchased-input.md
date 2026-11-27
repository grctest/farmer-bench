# Stage 4: Purchased input

Status: **`electricity` is buy-only with no sale counterpart.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/catalog/data/products/utility.json`: one product `electricity`, category utility, 12c/kWh.
- `sellLivestockProduct` rejects non-livestock (`src/farmbench/tools/livestock/registry-livestock-sales.ts:403-408`); `sell_forage` accepts hay/silage only (`src/farmbench/tools/registry/markets.ts:521-528`). Verdict: **buy-only confirmed**; export is a separate metered path.
