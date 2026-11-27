# Verification — `fertilizer-p2o5 / fertilizer-k2o`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `fertilizer-p2o5`, `fertilizer-k2o` catalog products | present | src/farmbench/catalog/data/products/fertilizer.json:17-40 |
| `ProductCatalogSchema` / `loadProductCatalog` | present | src/farmbench/catalog/products.ts:177, :211 |
| `CROP_IDS` | present | src/farmbench/catalog/schemas.ts:43 |
| `isFertilizerProductId` | present + callers | src/farmbench/engine/fertilizer.ts:17; registry-work-orders.ts:855; invariants.ts:717 |
| `fertilizerNutrientApplication` | present + callers | src/farmbench/engine/fertilizer.ts:32; crop-operations.ts:259; spatial-nutrients-spray-health.ts:519 |
| `p2o5KgHaToElementalPKgHa` / `k2oKgHaToElementalKKgHa` | present | src/farmbench/engine/soil.ts:780, :785 |
| `applyNutrients` | present + callers | src/farmbench/engine/soil.ts:636; crop-operations.ts:264; crop-completion.ts:1412 |
| `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA` (12) / `POTASSIUM_RUNOFF_THRESHOLD_KGHA` (90) | present | src/farmbench/engine/soil.ts:1237, :1239 |
| `phosphorusPotassiumRunoffKgHa` | present + callers | src/farmbench/engine/soil.ts:1247; agronomy-field-weather.ts:278; observe-views.ts:1734; observability.ts:2124 |
| `PK_BURN_RATIO_TRIGGER`, `PK_BURN_FLOOR`, `PK_BURN_SLOPE`, `PK_BURN_MIN_SOIL_KGHA` | present | src/farmbench/engine/spatial-nutrients-spray-health.ts:88-98 |
| `burnFactorsForSoil` | present + caller | src/farmbench/engine/spatial-nutrients-spray-health.ts:254; crop-nutrients.ts:292 |
| `applyLime` / `AMENDMENT_PROFILES` / `applySoilAmendment` | present | src/farmbench/engine/soil.ts:672; soil-amendments.ts:14, :99 (other entities) |
| `varietiesForCrop` / `rankVarieties` / `seedRateSeedsPerAcre` / `seedPopulationForCrop` | present | src/farmbench/engine/varieties.ts:189, :197; catalog/seed-populations.ts:193, :214 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `fertilise_field` (not `fertilize_field`) | present once | src/farmbench/tools/registry/field-work.ts:364 |
| `order_input` | present once | src/farmbench/tools/registry/inputs.ts:140 |
| `placeInputOrder` / `deliverDueInputOrders` | present | src/farmbench/engine/input-market.ts:488, :912 |
| `buildObservation` | present | src/farmbench/engine/observe.ts:2170 |

Absent-symbol checks: `fertilize_field` (exact) is absent — finding F-03. No other prompt-cited symbol for this entity is absent.

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact and CHANGELOG are dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or P/K profitability claimed.
- No source, test, catalog, config or `lat.md/` file modified.
