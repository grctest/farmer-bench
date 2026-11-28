# Stage — Identity and catalog (seed-* / variety ids)

Catalog SKU count is **17**, not the prompt's 15; the extra two are `seed-cut_flowers` and `seed-sunflower_flowers`. `CROP_IDS` admits both flower crops.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Seed SKUs | seed.json: 17 products, incl. 2 flower SKUs (source counted) | source-verified | present |
| Variety catalog | catalog/data/varieties/varieties.json: 9 rows / 7 crops | source-verified | present |
| CROP_IDS | catalog/schemas.ts#CROP_IDS; FLOWER_CROP_IDS (:68) | source-verified | present |
| Catalog schema | products.ts#ProductCatalogSchema (177), #loadProductCatalog (211) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input` for `seed-*`; `get_seed_population` read tool exposes band/planted/final stand.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Catalog loader validates price/units; `isSeedProductId` (input-market.ts) narrows seed SKUs.
- **Engine mutation:** None at identity stage.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** Catalog reference data detached at commit boundary.
- **Observation:** Population read tool discloses basis 'provisional catalog seed counts'.
- **Ledger/NAV:** None.

## Related findings

- F-01 (SKU count drift).

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
