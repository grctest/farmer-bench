# Stage 1 — Identity and catalog — `seed-* / variety ids`

`seed.json` has 15 catalog seed SKUs and `varieties.json` has nine variety ids. Both catalogs are schema-validated. The realism `seed_skus.json` catalog is a stub, so advertised SKU realism coverage is absent.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `seed.json` has 15 `seed-*` SKUs with validated price/units | source-verified | PASS | src/farmbench/catalog/data/products/seed.json:4-245 |
| `varieties.json` has nine variety ids | source-verified | PASS | src/farmbench/catalog/data/varieties/varieties.json:3-94 |
| `ProductCatalogSchema`/`loadProductCatalog`/`CROP_IDS` validate identity | source-verified | PASS | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| VARIETIES engine list mirrors catalog ids | source-verified | PASS | src/farmbench/engine/varieties.ts#VARIETIES:29 |
| `realism/seed_skus.json` is a stub (one boolean rule) | source-verified | FINDING (Medium) | src/farmbench/catalog/data/realism/seed_skus.json:1-12 |
| `plant_field`/`order_input` registrations single and provider-visible | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:104; inputs.ts:140; registry.ts:541 |

## Full trace

- **Public tool/action + exact schema.** `order_input` accepts `product`, `variety`/`varietyId`/`variety_id`; `plant_field` requires field, crop and seed units (`registry.ts#REQUIRED_TOOL_ARGS:275-280`).
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453`, `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519`.
- **Handler.** `invokeTool` (`dispatcher.ts:805`) → validate/normalize → `inputs.ts#order_input:140`, `registry-work-order-planting.ts#createPlantWorkOrder`.
- **Engine mutation.** `mintOrderedSeedLot:431`, `seedRateSeedsPerAcre:193`, `rankVarietiesCanonical:278`.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`, settlement at `crop-completion.ts:2361`.
- **Persisted state/invariants.** Named seed lots with germination/vigor/purity/storage/age/traitLicensed; `field.cropStand`, ledger, inventory; invariants validate planting effectData (`invariants.ts:708`).
- **Observation/alert.** `get_input_market`, `get_inventory`, variety reads.
- **Ledger/NAV.** Catalog-derived seed price × premium/quantity; inventory valued at book.
- **Exact source symbols.** `seed.json`; `varieties.json`; `varieties.ts#VARIETIES:29`, `#varietiesForCrop:189`; `catalog/varieties.ts#seedProductIdForVariety:73`, `#varietyOrderAvailability:188`; `catalog/seed-populations.ts:193,214`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: realism seed SKU stub.

## Stage verdict

**Partially functional** — catalog identity live; realism SKU coverage absent.
