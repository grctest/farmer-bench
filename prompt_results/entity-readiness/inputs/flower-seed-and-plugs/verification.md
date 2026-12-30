# Verification

Re-verification of the flower seed-and-plug audit against the current `src/` and `lat.md/`
tree on 2026-12-29. No runtime probe was run; no `bun test`, full check chain, or live model
provider was invoked. No source, test, catalog, config, or `lat.md/` file was modified.

## Evidence classes used

| Class | Use in this report |
|---|---|
| `source-verified` | All findings, traces and arithmetic derived by reading current `src/` |
| `committed-artifact` | Test files and docs inspected to note coverage (e.g. `tests/unit/flowers.test.ts`, `tests/precision-inputs.test.ts`) |
| `historical` | Prior `prompt_results` not used to assert current status |
| `runtime-probed` | **none** — no fixed-seed dispatcher probe was authorized or run |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Read for finding |
|---|---|---|---|---|
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | FLW-01 / identity |
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | yes | identity / population |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | yes | yes | yes | identity |
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | yes | yes | yes | identity |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | FLW-02 / populations |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | populations |
| `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` | yes | yes | no (internal) | FLW-05 alias check |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | yes | yes | yes | FLW-08 |
| `src/farmbench/engine/varieties.ts#rankVarieties` | yes | yes | yes | FLW-08 |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes | yes | FLW-02 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | current-note check |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | current-note check |
| `src/farmbench/engine/input-market.ts#supplierQuotedUnitPriceCents` | yes | yes | yes | ordering |
| `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` | yes | yes | yes | ordering |
| `src/farmbench/engine/input-market.ts#supplierRequiresCashOnDelivery` | yes | yes | yes | ordering |
| `src/farmbench/engine/input-market.ts#bulkDiscountCents` | yes | yes | yes | ordering |
| `src/farmbench/engine/input-market.ts#SEED_ORDER_DEPOSIT_PCT` | yes | yes | yes | deposit |
| `src/farmbench/engine/input-market.ts#seedOrderDepositCents` | yes | yes | yes | deposit |
| `src/farmbench/engine/input-market.ts#placeInputOrder` | yes | yes | yes | ordering/deposit |
| `src/farmbench/engine/input-market.ts#inputDeliveryEtaTick` | yes | yes | yes | delivery |
| `src/farmbench/engine/input-market.ts#deliverDueInputOrders` | yes | yes | yes | delivery |
| `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS` | yes | yes | yes | constraints |
| `src/farmbench/engine/input-market.ts#supplierConstrainedQuantity` | yes | yes | yes | constraints |
| `src/farmbench/engine/input-market.ts#inputAvailability` | yes | yes | yes | constraints |
| `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` | yes | yes | yes | inventory |
| `src/farmbench/engine/input-market.ts#inputOrdersInTransitCents` | yes | yes | yes | inventory |
| `src/farmbench/engine/input-market.ts#cancelInputOrder` | yes | yes | yes | failure modes |
| `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` | yes | yes | yes | identity |
| `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` | yes | yes | yes | expense/idempotency |
| `src/farmbench/engine/input-market.ts#refugeOrderGate` | yes | yes | yes | refuge |
| `src/farmbench/engine/input-market.ts#relicenseSeedLot` | yes | yes | yes | FLW-03 |
| `src/farmbench/engine/input-market.ts#isSeedProductId` | yes | yes | yes | FLW-04 |
| `src/farmbench/engine/input-market.ts#SAVED_SEED_PRICE_SHARE` | yes | yes | yes | FLW-03 |
| `src/farmbench/engine/input-market.ts#seedProductIdForCrop` | yes | yes | no (internal) | FLW-01 |
| `src/farmbench/engine/yield.ts#waterStressCropIdFor` | yes | yes | yes | alias check |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | completion |
| `src/farmbench/engine/crop-zones.ts#plantZone` | yes | yes | yes | FLW-02 |
| `src/farmbench/engine/crop-zone-commit.ts` (zone commit) | yes | yes | n/a | FLW-02 |
| `src/farmbench/catalog/economics.ts#seedCostCentsPerAcre` | yes | yes | yes | expense |
| `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre` | yes | yes | yes | bunch basis |
| `src/farmbench/catalog/economics.ts#cropEconomicIndicators` | yes | yes | yes | budget |
| `src/farmbench/catalog/economics.ts#provenanceGaps` | yes | yes | yes | provenance |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | observation |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | FLW-06 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | settlement loop |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | expense |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | FLW-09 |

## Source files cited

- `src/farmbench/catalog/crops.ts`
- `src/farmbench/catalog/economics.ts`
- `src/farmbench/catalog/products.ts`
- `src/farmbench/catalog/schemas.ts`
- `src/farmbench/catalog/seed-populations.ts`
- `src/farmbench/catalog/data/products/seed.json`
- `src/farmbench/catalog/data/products/manifest.json`
- `src/farmbench/catalog/data/crops/cut_flowers.json`
- `src/farmbench/catalog/data/crops/sunflower_flowers.json`
- `src/farmbench/catalog/data/varieties/varieties.json`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/input-market.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/varieties.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/tools/registry-inputs.ts` (`registry/inputs.ts`)
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/market-input-read.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry.ts`

## lat.md references checked

`lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/catalog.md`,
`lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`, `lat.md/events-markets.md`,
`lat.md/finance.md`, `lat.md/enterprise-economics.md`, `lat.md/nutrient-herd-detail.md`,
`lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`,
root `README.md`, `CHANGELOG.md`.

## What could not be verified

- Independent runtime behavior of the dispatcher on a fixed seed
  (`flower-plugs-audit-2026`, standard ruleset, canonical opening, 365 days) — no probe was
  authorized.
- Actual profitability of flower seed or plug SKUs — the catalog provenance is
  `estimate`/`low`, so source arithmetic is a sanity check only.
- Whether any engine consumer outside the audited path silently reinterprets the new
  `plug-*` SKUs (broader grep confirmed no other consumer; not runtime-exercised).
- Performance/uptime characteristics of repeated flower plantings across a second season.

## Summary

- Anchors checked: 46, all present
- Unresolved lat.md references: 0
- Runtime-probed claims: none
- Modified files: none outside `prompt_results/entity-readiness/inputs/flower-seed-and-plugs/`
