# Stage 1 — Identity, catalog and discovery

**Outcome:** fully functional (source-verified), with Low finding F-06 (duplicate variety authority).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Catalog `corn` exists with name `Corn (field)`, GDD 10/30 °C / 1425 °C-days / no vernalization | source-verified | `src/farmbench/catalog/data/crops/corn.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | pass |
| `CROP_IDS` includes `corn` and `corn_early` | source-verified | `src/farmbench/catalog/schemas.ts#CROP_IDS` | pass |
| Planting window Apr 15–Jun 5, optimal Apr 25–May 20, harvest Sep 20–Nov 10, ceiling 220 bu/ac, spot 460 ¢/bu, N reference 148 | source-verified | `crops/corn.json` | pass |
| Seed rate 33,500 seeds/ac, final-stand fraction 0.955 | source-verified | `catalog/seed-populations.ts#seedPopulationForCrop`; `crops/corn.json` | pass |
| Engine varieties distinct: `corn-95rm`, `corn-105rm`, `corn-115rm`; `corn_early_95rm` under `corn_early` | source-verified | `engine/varieties.ts#VARIETIES`, `#varietiesForCrop` | pass (see F-06) |
| Catalog varieties `corn_early_95rm`, `corn_full_110rm` co-existing with engine list | source-verified | `catalog/data/varieties/varieties.json`; `catalog/varieties.ts#varietiesForCropFromCatalog`; `tools/registry-work-order-planting.ts` | F-06 (Low) |
| `SEED_BUSHEL_CROP.corn_early = 'corn'` bushel-weight alias only | source-verified | `catalog/seed-populations.ts#SEED_BUSHEL_CROP` | pass |
| `waterStressCropIdFor('corn_early') → 'corn'` (same Ky curve) | source-verified | `engine/yield.ts#waterStressCropIdFor` | pass |
| `ip_corn` programme: premium 50 ¢/bu, approved SKU `seed-corn`, 2% off-type tolerance, documents (approved_seed_sku, isolation_record, cleanout_log, off_type_sample), stewardship audit | source-verified | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#identityPreservedSettlementCents`, `#specialtyIdentityGates`, `OFF_TYPE_TOLERANCE_PCT` | pass |
| `seed-corn_early` normalises to `seed-corn` for the approved-SKU gate, but a `corn_early` variety is still blocked unless off-type tolerance is met | source-verified | `engine/specialty-contracts.ts#seedSkuGateMet` (calls `isApprovedSeedSku`), `#specialtyIdentityGates` (`cornEarlyBlocked`) | pass |
| `get_crop_guide` publishes planting/optimal/harvest window, final planting day, GDD targets, stages, safe-storage moisture, varieties, specialty programmes | source-verified | `tools/registry/observability.ts#getCropGuide` (`observabilityToolEntries`) | pass |
| `get_field_status` publishes stage, GDD, predicted flowering, harvest window, 7-day predicted harvest moisture | source-verified | `tools/registry/observability.ts#getFieldStatus`; `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` | pass |

## End-to-end trace

- **Tool/schema**: `get_crop_guide` (order 7.5, phase `*`, domain `observe`, read-only;
  provider schema is generated closed from `fallbackArgKeysFor`); `get_field_status`
  (order 1.5, phase `*`).
- **Registry/availability**: both in `observabilityToolEntries`, always available
  (`phase: '*'`, no prerequisite).
- **Handler**: `getCropGuide.invoke` reads `findCropDefinition(context.catalog.crops, crop)`;
  `getFieldStatus.invoke` reads `field.cropStand` and the catalog crop.
- **Engine reads**: `loadCropCatalog` / `findCropDefinition` (`catalog/crops.ts`),
  `varietiesForCrop` (`engine/varieties.ts`), `SPECIALTY_PROGRAMME_TERMS`.
- **Observation**: catalog window, GDD, stages, harvest window, yield ceiling, base
  price, handling profile, varieties and specialty programmes are all returned.
- **Settlement/NAV**: not applicable (read-only).
- **Invariants**: catalog validation via `validateCatalogValue`; unused here.

## Notes

- `corn_early` is a distinct catalog entity with its own 1250 °C-day GDD, 1250-vs-1425
  maturity, 195 bu/ac ceiling, earlier windows and 0.012/day late slope. Aliasing to
  `corn` is limited to bushel weight, water-stress Ky, stress-shape and grain-handling
  lookups, which is agronomically consistent.
- F-06: `get_crop_guide` exposes only the engine `VARIETIES` list, while
  `plant_field` also accepts catalog varieties (`corn_full_110rm`, `corn_early_95rm`).
  Two authorities can drift; see [findings-and-fixes.md](findings-and-fixes.md).
