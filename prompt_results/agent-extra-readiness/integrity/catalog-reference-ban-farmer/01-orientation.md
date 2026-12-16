# Stage 1 — Orientation

Question: do observation tools surface stored catalog ids distinctly from catalog definitions?

## What works

- State records carry string ids and scalar values (e.g. `productId`, `cropId`, `machineId`), while the catalog bundle lives beside the state in `FarmRun.catalog` and is deep-frozen at load (`src/farmbench/catalog/loader.ts#loadCatalogBundle`) (source-verified).
- Tool readouts resolve ids against the catalog at read time (`findTool`, `findCropDefinition`, …) instead of storing resolved objects; `state-seams.md#Catalog references` documents the rule.

## What is broken or missing

- Nothing at orientation.

## Evidence

- Source-verified: `catalog-reference.ts` header; `loader.ts`.
