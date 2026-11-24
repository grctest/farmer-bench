# Stage 6 — Sale (v4)

**Works.** `sellFish` (`src/farmbench/engine/animal-enterprises.ts:682`) is reachable through the `sell_fish` tool (registered; `input-schema-fallbacks.json` includes it) and posts real cash. **Fixed since v3 (N6):** the sale now prices consumed lots from their settled `valueCents / quantity` (`:706,713`) rather than a flat 180¢/lb, so grade and care quality reach cash; harvest bakes the grade multiplier into `valueCents` (`:558-559`).

**New caveat (lien guard).** Fish sales now refuse lots under a recorded lien with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool:'release_lien'` (`src/farmbench/tools/registry/crop-animal-expansion.ts:506-514`), so an agent must release the lien before cash posts.

**Still-open (F1/F7).** The underlying price is still a module constant `FISH_CENTS_PER_LB = 180` (`:31`) with no catalog/provisional/source-register row, and the per-fingerling margin is negative (−30¢). Grade pricing cannot rescue a negative base margin. Source-verified, runtime not re-probed.

**Fix.** Reprice and register fish in the catalog (external-data decision); keep the grade-to-cash path intact.
