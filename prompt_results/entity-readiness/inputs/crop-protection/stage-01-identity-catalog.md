# Stage — Identity and catalog (crop protection SKUs)

`crop_protection.json` supplies the SKUs with validated price/per-L unit; identity is catalog-backed, not caller-supplied.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| SKU catalog | catalog/data/products/crop_protection.json (56 lines) | source-verified | present |
| Schema | products.ts#ProductCatalogSchema (177), #loadProductCatalog (211) | source-verified | present |
| CROP_IDS | catalog/schemas.ts#CROP_IDS | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input`; `spray_field` work order (registry/field-work.ts:186).
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578) is the single registry; `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Catalog load validates price/units.
- **Engine mutation:** None at identity stage.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** Catalog reference data.
- **Observation:** No identity defect.
- **Ledger/NAV:** None.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
