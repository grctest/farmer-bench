# Verification — `mycorrhizal_inoculant / seed_treatment`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `AMENDMENT_PROFILES.mycorrhizal_inoculant` (2600, 1.12, 120) | present | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:33-41 |
| `AMENDMENT_PROFILES.seed_treatment` (1500, 1.05, 60) | present | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:42-50 |
| `seed_treatment` callers outside profile | **absent** | only soil-amendments.ts:42-43 — finding F-01 |
| `mycorrhizal_inoculant` callers outside profile | **absent** | only soil-amendments.ts:33-34 (generic id path via `isAmendmentId`) |
| Catalog biological SKUs | **absent** | src/farmbench/catalog/data/products/soil_amendment.json (lime only) — finding F-02 |
| `isAmendmentId` / `AmendmentId` | present | src/farmbench/engine/soil-amendments.ts:54, :63 |
| `applySoilAmendment` | present + caller | src/farmbench/engine/soil-amendments.ts:99; tools/registry/soil-amendments.ts:34 |
| `amendmentUptakeFactor` / `amendmentWaterFactor` / `amendmentNitrogenCredit` | present + callers | src/farmbench/engine/soil-amendments.ts:163, :179, :193; agronomy.ts:1164, :1399; tools/registry/soil-amendments.ts:69-71 |
| `MAX_AMENDMENTS_PER_FIELD` (6) / `MAX_AMENDMENT_UPTAKE_FACTOR` (1.2) | present | src/farmbench/engine/soil-amendments.ts:57, :60 |
| `apply_soil_amendment` / `get_amendment_status` | present once each | src/farmbench/tools/registry/soil-amendments.ts:21, :49 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98 |
| `buildObservation` / `Observation.amendmentCount` | present | src/farmbench/engine/observe.ts:2170, :707 |
| `ProductCatalogSchema` / `loadProductCatalog` / `CROP_IDS` | present | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| `varietiesForCrop` / `rankVarieties` / `seedRateSeedsPerAcre` / `seedPopulationForCrop` | present (other entity) | src/farmbench/engine/varieties.ts:189, :197; catalog/seed-populations.ts:193, :214 |

Absent-symbol checks: `seed_treatment` has no seed-lot/planting caller (F-01); no catalog biological SKUs (F-02). No other prompt-cited symbol is absent.

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact/CHANGELOG dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or biologicals profitability claimed.
- No source, test, catalog, config or `lat.md/` file modified.
