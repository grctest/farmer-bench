# Stage 1 — Identity, catalog and discovery

**Result: partially functional.** Flower seed and plug SKUs and both target
crops load with validated price/units; plug ids sit outside the planting seed
identity (FLW-01, Critical).

Gates: **E pass, R pass, X pass, F partial, O pass, S pass, P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Four distinct flower SKUs (`seed-cut_flowers` 8c/seed, `seed-sunflower_flowers` 12c/seed, `plug-cut_flowers` 45c/cell, `plug-sunflower_flowers` 60c/cell), all `category: 'seed'`, provenance `estimate`/`low` | `src/farmbench/catalog/data/products/seed.json#products` (lines 246–308) | source-verified |
| Product catalog loads category files, validates via TypeBox/Ajv, rejects duplicate ids and dangling index links | `src/farmbench/catalog/products.ts#loadProductCatalog`, `#ProductCatalogSchema` (177–193, 211–259), `#parseProductCatalog` (288+) | source-verified |
| `CROP_IDS` is a closed 17-id union admitting `cut_flowers` and `sunflower_flowers`; `FLOWER_CROP_IDS` is a closed 2-id subset | `src/farmbench/catalog/schemas.ts#CROP_IDS` (44–62), `#FLOWER_CROP_IDS` (69), `#CropIdSchema` (83), `#isCatalogCropId` (92) | source-verified |
| Both crops carry `category: 'flowers'`, `stand_life_years: 1`, cut plans, `bunch/ac` yield, `bunch` price, seeds/ac rates, `estimate`/`low` provenance; load validates windows/GDD/populations | `src/farmbench/catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#parseCropCatalog`, `#assertCanonicalGddUnits`; `src/farmbench/catalog/seed-populations.ts#assertSeedPopulations` | source-verified |
| `isSeedProductId` admits only `seed-*`, `seed`, `*_seed`; plug ids are excluded | `src/farmbench/engine/input-market.ts#isSeedProductId` (517–523) | source-verified |
| Plant order resolves a lot by exact `seed-<cropId>` (or `seed-<cropId>::variety`); no plug branch | `src/farmbench/engine/input-market.ts#seedProductIdForCrop` (1374–1376), `#seedLotsForPlantOrder` (1379–1393); `src/farmbench/tools/registry-work-order-planting.ts#resolveSeedInventory` (445–515) | source-verified |
| Flower identity rejects oilseed `sunflower` | `src/farmbench/engine/flower-contract.ts#isFlowerCropId` (67–69) using `FLOWER_CROP_IDS` | source-verified |
| No single generic SKU collapses the three crops: seed SKUs are `seed-cut_flowers`, `seed-sunflower_flowers`, `seed-sunflower`; oilseed keeps `lb` base | `src/farmbench/catalog/data/products/seed.json`, `src/farmbench/catalog/data/crops/sunflower.json`; `lat.md/flowers.md#Catalog identity and units` | source-verified |

## Complete trace

- **Public tool/action and schema.** `order_input` (`src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, order 51, phase `M/A/E`, `inputActionSchema('order_input')`). It resolves `product`/`item` against `context.catalog.products.products` — a caller-supplied id only selects a catalog row; price and unit come from the row. Flower seed/plug SKUs are discoverable through this catalog-backed surface and the `get_input_market` read tool.
- **Registration and availability.** Single registration in `inputsToolEntries`; `TOOL_REGISTRY` throws on duplicate names at module load (`tools.md#Tool registry`). `availableToolsForState` applies phase, `available`, `prerequisite`, external-labor and livestock gates; `order_input` has no seed-specific state gate, so it is always provider-visible in `M/A/E`.
- **Handler → engine mutation.** `order_input.invoke` → `placeInputOrder` (`input-market.ts#placeInputOrder`); flower SKUs use the normal `category === 'seed'` branch, which mints a named seed lot and stamps `specialtyIdentity.approvedSkuId = product.id` (lines 857–878).
- **Scheduler/Night caller.** Delivery is applied by `deliverDueInputOrders` on morning ticks (see stage 4). Planting consumption/binding by `createPlantingWorkOrder` and `scheduler/index.ts` (see stage 5).
- **Persisted state and invariants.** Catalog rows are validated at load; the product bundle is frozen (`catalog-loaders.md`), so an agent cannot mutate catalog truth. `state.inventory` lot carries `productId`, `quantity`, `unit`, `valueCents`, `seedLot`, `specialtyIdentity`.
- **Observation/alert.** `get_input_market` publishes the quote and availability from catalog truth; unknown SKU → `UNKNOWN_ID`.
- **Ledger/NAV settlement.** Order debits `prepaid_expenses` and credits `cash` once (stage 3); expense reaches NAV only at planting (stage 6).
- **Exact source symbols.** As in the evidence matrix.

## Finding

**FLW-01 (Critical).** `plug-cut_flowers` and `plug-sunflower_flowers` are
valid catalog products and are purchasable, but `isSeedProductId` excludes them
and `seedProductIdForCrop`/`resolveSeedInventory` only accept `seed-<cropId>`.
A plug lot therefore cannot satisfy a plant order, so the plug SKUs cannot
complete a purchasing-to-planting loop. Exact fix and regressions:
`findings-and-fixes.md#FLW-01`.
