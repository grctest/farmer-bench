# Verification — `compost`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `AMENDMENT_PROFILES.compost` (4200, 1.04, 0.08, 18, 365) | present | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:14-23 |
| `isAmendmentId` / `AmendmentId` | present | src/farmbench/engine/soil-amendments.ts:54, :63 |
| `applySoilAmendment` | present + caller | src/farmbench/engine/soil-amendments.ts:99; tools/registry/soil-amendments.ts:34 |
| `amendmentUptakeFactor` / `amendmentWaterFactor` / `amendmentNitrogenCredit` | present + callers | src/farmbench/engine/soil-amendments.ts:163, :179, :193; agronomy.ts:1164, :1399; tools/registry/soil-amendments.ts:69-71 |
| `amendmentNitrogenCreditPerTick` | present + caller | src/farmbench/engine/crop-nutrients.ts:38; agronomy.ts:812 |
| `MAX_AMENDMENTS_PER_FIELD` (6) / `MAX_AMENDMENT_UPTAKE_FACTOR` (1.2) | present | src/farmbench/engine/soil-amendments.ts:57, :60 |
| `applyNutrientFlux` (live N credit path) | present | src/farmbench/engine/soil.ts:697; agronomy.ts:815 |
| `apply_soil_amendment` / `get_amendment_status` | present once each | src/farmbench/tools/registry/soil-amendments.ts:21, :49 |
| Catalog compost SKU | **absent** | src/farmbench/catalog/data/products/soil_amendment.json (lime only) — finding F-01 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98 |
| `buildObservation` / `Observation.amendmentCount` | present | src/farmbench/engine/observe.ts:2170, :707 |
| `ProductCatalogSchema` / `loadProductCatalog` / `CROP_IDS` | present | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| `fertilizerNutrientApplication` / `applyNutrients` / `applyLime` | present (other entities) | src/farmbench/engine/fertilizer.ts:32; soil.ts:636, :672 |

Absent-symbol checks: catalog compost SKU is absent (finding F-01). No other prompt-cited symbol is absent.

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact/CHANGELOG dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or compost profitability claimed.
- No source, test, catalog, config or `lat.md/` file modified.
