# Stage 1 — Identity, catalog and discovery

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-01, SEED-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. Runtime **not re-probed**; all claims are **source-verified (S)** against current `src/` with **committed-artifact (CA)** intent from `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Product catalog loads validated SKUs from `catalog/data/products/` | `catalog/products.ts#loadProductCatalog:211`, `#ProductCatalogSchema:177` | source-verified | Exposed ✓ (generic) |
| No flower seed or plug SKU is shipped | `catalog/data/products/` (directory + grep) | source-verified | **Exposed ✗** (SEED-01) |
| `CROP_IDS` has 15 ids, no flower targets | `catalog/schemas.ts#CROP_IDS:43-59`; `CropIdSchema:70` | source-verified | Reachable ✗ |
| Crop catalog globs 15 JSON files; no flower row | `catalog/crops.ts#loadCropCatalog:11-39`; `catalog/data/crops/` | source-verified | Reachable ✗ |
| Seed SKU id convention is `seed-${cropId}` | `catalog/economics.ts#findSeedProduct:239-244`; `engine/input-market.ts#seedProductIdForCrop:1255-1257` | source-verified | Effective ✗ |
| `isSeedProductId` recognizes `seed-*`, `seed`, `*_seed` only | `engine/input-market.ts#isSeedProductId:453-459` | source-verified | Effective ✗ (plugs, SEED-03) |
| Loader hash pins catalog content; cross-references reject unknown crops | `catalog/loader.ts#loadCatalogBundle`, `#hashCatalogBundle`; `lat.md/catalog.md:9-11` | source-verified (CA for doc) | Effective ✓ (generic) |
| Design docs list eight input prompts, no flower SKU text | `lat.md/plan-prompts.md:43,55`; grep of `lat.md/*.md`/root docs | committed-artifact | CA (SEED-11) |

## Full trace

- **Public tool / action + schema.** `order_input` (`inputs` domain) in `tools/registry/inputs.ts#inputsToolEntries`; `get_crop_guide`/`get_field_status` for discovery. Registry path: `tools/registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802`, `#availableToolsForState:714`; dispatcher path `runner/dispatcher.ts:832`, validation `runner/tool-validation.ts:39`, normalization `tools/registry-types.ts:325`.
- **Registration / availability predicate.** `order_input` is provider-visible and phase-gated; a flower product id has no catalog row, so `placeInputOrder` (`input-market.ts:532`) cannot resolve a product.
- **Handler.** `placeInputOrder` validates quantity, product, supplier and cash; no flower SKU reaches it. `mintOrderedSeedLot:475` is called only for seed-category orders (`:793`).
- **Engine mutation.** Generic order mutates `state.scheduled`/`state.finance`; no flower order.
- **Scheduler / Night caller.** `inputDeliveryEtaTick:954` / `deliverDueInputOrders:976` in the Morning tick; no flower delivery.
- **Persisted state and invariants.** `state.scheduled`, `state.inventory`, `state.extendedSystems.inputMarket`; `assertStateInvariants:102`. No flower lot to validate.
- **Observation / alert.** `buildObservation:2280` has no flower SKU; `get_crop_guide` returns empty window for flower crops.
- **Ledger / NAV settlement.** Deposit and expense post through `postLedgerEntry:141` only for resolvable SKUs.
- **Exact symbols.** `catalog/products.ts:177,211`; `catalog/data/products/`; `catalog/schemas.ts:43`; `catalog/crops.ts:11`; `catalog/economics.ts:239`; `input-market.ts:453,532,1255`; `registry.ts:578,714`; `lat.md/catalog.md:9`.

## Defects

SEED-01 (Critical): no SKU and no target crop id. SEED-03 (High): plug classification. SEED-11 (Low, CA): docs omit the SKUs.
