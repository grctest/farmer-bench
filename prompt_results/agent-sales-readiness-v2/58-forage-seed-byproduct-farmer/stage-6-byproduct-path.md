# Stage 6: Byproduct path

Status: **No byproduct sale branch exists; non-livestock products are rejected.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:356-418`) requires `product.category === "livestock"` (`:403-408`) and a species mapping (`:409-418`); no byproduct branch is reachable.
- Product catalogs contain no byproduct category; `byproductSaleGate` refuses digestate/seed. Verdict: **verified absence** — phantom byproduct revenue impossible.
