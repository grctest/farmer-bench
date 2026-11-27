# Verification — `biochar`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `AMENDMENT_PROFILES.biochar` (9800, 1.07, 0.12, 0, 730) | present | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:24-32 |
| `isAmendmentId` / `AmendmentId` | present | src/farmbench/engine/soil-amendments.ts:54, :63 |
| `applySoilAmendment` | present + caller | src/farmbench/engine/soil-amendments.ts:99; tools/registry/soil-amendments.ts:34 |
| `amendmentUptakeFactor` / `amendmentWaterFactor` | present + callers | src/farmbench/engine/soil-amendments.ts:163, :179; agronomy.ts:1164, :1399 |
| `amendmentNitrogenCreditPerTick` (biochar N = 0) | present | src/farmbench/engine/crop-nutrients.ts:38; soil-amendments.ts:30 |
| `MAX_AMENDMENTS_PER_FIELD` / `MAX_AMENDMENT_UPTAKE_FACTOR` | present | src/farmbench/engine/soil-amendments.ts:57, :60 |
| `untilDay = Math.min(730, …)` truncation | present | src/farmbench/engine/soil-amendments.ts:123 — finding F-01 |
| `untilYearIndex` year rollover | present | src/farmbench/engine/soil-amendments.ts:130; isActive :82-96 |
| `apply_soil_amendment` / `get_amendment_status` | present once each | src/farmbench/tools/registry/soil-amendments.ts:21, :49 |
| Catalog biochar SKU | **absent** | src/farmbench/catalog/data/products/soil_amendment.json (lime only) — finding F-02 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98 |
| `buildObservation` / `Observation.amendmentCount` | present | src/farmbench/engine/observe.ts:2170, :707 |
| `ProductCatalogSchema` / `loadProductCatalog` / `CROP_IDS` | present | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| `fertilizerNutrientApplication` / `applyNutrients` / `applyLime` | present (other entities) | src/farmbench/engine/fertilizer.ts:32; soil.ts:636, :672 |

Absent-symbol checks: catalog biochar SKU absent (finding F-02). The `applySpray`-style absent symbol does not apply; all other cited symbols present.

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact/CHANGELOG dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or biochar profitability claimed; 730-day benefit not assumed to mature within horizon.
- No source, test, catalog, config or `lat.md/` file modified.
