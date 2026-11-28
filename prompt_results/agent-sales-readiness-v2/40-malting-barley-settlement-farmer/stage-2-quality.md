# Stage 2 — Quality

**Works (source-verified).** `maltingBarleyQuality(input)` (`src/farmbench/engine/crop-quality.ts:1561`) computes protein/moisture/germination spec from real crop state and history. Its live caller is `src/farmbench/engine/crop-completion.ts:1816`, which runs at harvest and persists the result (`:1816-1823`); nitrogen response bands feeding that calculation are documented in `crop-nutrients.ts:125` and rotation memory in `engine/state/foundation-seams.ts:230`. The sale path reads the persisted report (`markets-specialty.ts:1423-1468`), so a stale displayed label cannot substitute for measured quality.

**Broken / missing.** No quality-stage defect. The suspected "advisory helper not read by settlement" seam is **resolved**: `crop-completion.ts` calls the quality helper and `markets-specialty.ts` reads the persisted result (indirection is by design, stage 4).

**Fix.** None in quality. Preserve the persisted-report handoff; do not recompute quality at sale time from caller inputs.

Grounding: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crop-operations.md`, `lat.md/catalog-domains.md`.
