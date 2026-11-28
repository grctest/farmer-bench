# Stage 3 — Price helper

**Works (source-verified).** `finishedGoodPriceCentsPerKg(product)` (`src/farmbench/engine/value-added-processing.ts:195-205`) reads `PROCESSING_LINES[kind].salePriceCentsPerKg` and has live callers:

- `markets.ts:125` inside `sellFinishedGoodLot` — sets the price the sale settles from.
- `markets.ts:669` in the public sale tool's inventory filter.
- `market-channels.ts:384` for finished-good lots sold through a direct channel.
- `tools/registry/value-added-processing.ts:109` for the status read.

So the published price is not advisory; it becomes `sellSpotLot`'s price argument at `markets.ts:181-189`. The suspected "helper never called / caller price used" seam is **resolved**.

**Broken / missing.** No price-stage defect. The prices themselves are provisional estimate/low (finding F-05 refers to provenance, not wiring).

**Fix.** None in the helper; calibrate the register if the magnitudes matter for profitability (see F-05).

Grounding: `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`.
