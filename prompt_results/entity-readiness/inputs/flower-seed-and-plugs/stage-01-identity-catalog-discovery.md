# Stage — Identity, catalog and discovery — Flower seed and plug SKUs — Partially functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Flower seed SKUs load with price/unit | SV | `catalog/data/products/seed.json:246,262` | PASS — seed-cut_flowers 8¢/seed, seed-sunflower_flowers 12¢/seed |
| CROP_IDS admits both flower crops | SV | `catalog/schemas.ts:43,59-68` | PASS — FLOWER_CROP_IDS subset |
| Plug SKU distinct from seed SKU | SV | `catalog/data/products/* (no plug row anywhere)` | GAP — F-01 |
| No generic SKU collapses three crops | SV | `seed.json + seedProductIdForCrop` | PASS — seed-sunflower vs seed-sunflower_flowers distinct |

## Complete trace

- **Tool**: Catalog loaders and input-order tools; provider-visible through registry.
- **Schema**: Product and crop ids admitted by validated schemas; no placeholder SKU.
- **Availability**: Seed SKUs available in M/A/E; no plug SKU exists to expose.
- **Handler**: `loadProductCatalog`/`ProductCatalogSchema` validate price and unit; `loadCropCatalog` resolves crop rows.
- **Mutation**: Catalog is immutable state; orders reference validated ids.
- **Night**: No Night caller for catalog identity.
- **State**: Product/crop identity persisted in catalog and referenced by lots and work orders.
- **Observation**: Catalog reads disclose SKU, price and unit.
- **Ledger**: Catalog load posts nothing; price becomes order truth.

## Open findings for this stage

- `F-01` (see `findings-and-fixes.md`)
- `F-05` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. Open finding(s) carried here: `F-01`, `F-05`. No runtime provider or full suite was run.
