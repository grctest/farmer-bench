# Verification — `fertilizer-n`

## Symbol grep ledger (all source-verified by direct grep against current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `fertilizer-n` catalog product | present | src/farmbench/catalog/data/products/fertilizer.json:5-16 |
| `ProductCatalogSchema` | present | src/farmbench/catalog/products.ts:177 |
| `loadProductCatalog` | present | src/farmbench/catalog/products.ts:211 |
| `CROP_IDS` | present | src/farmbench/catalog/schemas.ts:43 |
| `isFertilizerProductId` | present + callers | src/farmbench/engine/fertilizer.ts:17; registry-work-orders.ts:855; invariants.ts:717 |
| `isNitrogenFertilizerProductId` | present + caller | src/farmbench/engine/fertilizer.ts:24; crop-operations.ts:278 |
| `fertilizerNutrientApplication` | present + callers | src/farmbench/engine/fertilizer.ts:32; crop-operations.ts:259; spatial-nutrients-spray-health.ts:519 |
| `applyNutrients` | present + callers | src/farmbench/engine/soil.ts:636; crop-operations.ts:264; crop-completion.ts:1412 |
| `applyLime` | present | src/farmbench/engine/soil.ts:672 (lime entity) |
| `phQualityFactor` | present + callers | src/farmbench/engine/soil.ts:687; agronomy.ts:1403; nutrient-demand.ts:675 |
| `AMENDMENT_PROFILES` / `applySoilAmendment` | present | src/farmbench/engine/soil-amendments.ts:14, :99 (engine-only, other entities) |
| `varietiesForCrop` / `rankVarieties` | present | src/farmbench/engine/varieties.ts:189, :197 |
| `seedRateSeedsPerAcre` / `seedPopulationForCrop` | present | src/farmbench/catalog/seed-populations.ts:193, :214 |
| `runTick` | present | src/farmbench/engine/tick.ts:80 |
| `postLedgerEntry` | present | src/farmbench/engine/ledger.ts:141 |
| `scoreFarmRun` | present | src/farmbench/engine/scoring.ts:930 |
| `assertStateInvariants` | present | src/farmbench/engine/state/invariants.ts:98 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; src/farmbench/tools/registry-types.ts:311; src/farmbench/runner/dispatcher.ts:805 |
| `fertilise_field` (not `fertilize_field`) | present once | src/farmbench/tools/registry/field-work.ts:364 |
| `order_input` | present once | src/farmbench/tools/registry/inputs.ts:140 |
| `placeInputOrder` / `deliverDueInputOrders` | present | src/farmbench/engine/input-market.ts:488, :912 |
| `splitNitrogenEfficacy` | present + caller | src/farmbench/engine/nutrient-timing.ts:206; crop-operations.ts:248 |
| `burnFactorsForSoil` / N burn constants | present + callers | src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER:77; crop-nutrients.ts:292 |
| `buildObservation` | present | src/farmbench/engine/observe.ts:2170 |

Absent-symbol checks: `fertilize_field` (exact) is **absent** — finding F-03. No other prompt-cited symbol for this entity is absent.

## Evidence classes used

- **source-verified** — every wiring/authority/state claim in this pack, derived by direct read and grep of current `src/`.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` and CHANGELOG entries are dated evidence only; not used as proof of current runtime behavior.
- **runtime-probed** — none. No dispatcher probe, `bun test`, live provider or full check chain was run.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona: seed 1001 / `standard` / canonical opening / 365-day horizon is an analytical frame, not a completed run.
- No claim of runtime success, terminal-state arrival, or positive N profitability is made.
- Source-only arithmetic establishes wiring and guard presence, not that a dispatcher path succeeds on any fixed seed.
- No source, test, catalog, config or `lat.md/` file was modified during this audit.
