# Stage 1 — Identity and catalog — `lime`

`soil_amendment.json#lime` is the only catalog soil amendment product, with validated price/units. Catalog soil amendments are distinct from the engine-only amendment profiles (compost/biochar/biologicals).

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `soil_amendment.json` contains exactly one product, `lime`, 3500¢/t | source-verified | PASS | src/farmbench/catalog/data/products/soil_amendment.json:4-21 |
| `ProductCatalogSchema`/`loadProductCatalog` validate/load it | source-verified | PASS | src/farmbench/catalog/products.ts#ProductCatalogSchema:177, #loadProductCatalog:211 |
| `coop_standard` supplier offers `soil_amendment` category | source-verified | PASS | src/farmbench/catalog/data/products/manifest.json:48-58 |
| `apply_lime` registration single and provider-visible | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:377; src/farmbench/tools/registry.ts:541 |
| Catalog lime unit `t` with unresolved ton conversion noted | source-verified | PARTIAL | src/farmbench/catalog/data/products/soil_amendment.json:15 |
| `AMENDMENT_PROFILES` does not include lime (engine-only profiles are separate) | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:14-51 |

## Full trace

- **Public tool/action + exact schema.** `apply_lime` (field_work, action `lime`, phase M/A/E) accepts `fieldId`/`field_id`, `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`/`tons_per_acre`, optional `productId` (defaults `lime`), `incorporationPlanned`, machine/operator, zones. `order_input` buys lime by catalog id.
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453`, `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519`.
- **Handler.** `invokeTool` (`dispatcher.ts:805`) → validate/normalize → `createLimeWorkOrder` (`registry-work-order-lime.ts:21`).
- **Engine mutation.** `applyLimeWorkOrder` (`crop-operations.ts:377`) → `applyLime` (`soil.ts:672`).
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`, completion at `crop-completion.ts#applyCropWorkOrderCompletion:2361`.
- **Persisted state/invariants.** `field.soil.ph`, `field.lime`, inventory `t` lots, ledger; `invariants-foundation.ts:72-76` validates lime record.
- **Observation/alert.** `limeStaleStatus` in `observe-alerts.ts:1806`, `observe.ts:1036`.
- **Ledger/NAV.** Catalog price via `placeInputOrder`; soil pH value in `scoring.ts` NAV (soil N/P/K priced, pH via quality at sale).
- **Exact source symbols.** `soil_amendment.json#lime`; `registry-work-order-lime.ts#createLimeWorkOrder:21`; `soil.ts#applyLime:672`; `soil-grading.ts#limeStaleStatus:347`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — identity catalog-backed; unit interpretation documented as unresolved.
