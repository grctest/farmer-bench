# Verification — `seed-* / variety ids`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `seed.json` 15 SKUs | present | src/farmbench/catalog/data/products/seed.json:4-245 |
| `varieties.json` 9 ids | present | src/farmbench/catalog/data/varieties/varieties.json:3-94 |
| `ProductCatalogSchema` / `loadProductCatalog` / `CROP_IDS` | present | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| `VARIETIES` / `varietiesForCrop` / `rankVarieties` | present | src/farmbench/engine/varieties.ts:29, :189, :197 |
| `rankVarieties` caller | advisory only | src/farmbench/tools/registry/observe.ts:1396 — finding F-03 |
| `rankVarietiesCanonical` | present + caller | src/farmbench/engine/varieties.ts:278; registry-work-order-planting.ts:1297 |
| `resolveVarietyTraits` | present + caller | src/farmbench/engine/crop-completion.ts:331, :737 |
| `seedRateSeedsPerAcre` / `seedPopulationForCrop` | present + callers | src/farmbench/catalog/seed-populations.ts:193, :214; registry-work-order-planting.ts:794; crop-completion.ts:904 |
| `germinationFactor` / `seedLotPlantingEligibility` | present | src/farmbench/engine/varieties.ts:360, :333 |
| `seedProductIdForVariety` / `applyPremiumMultiplier` / `varietyOrderAvailability` | present | src/farmbench/catalog/varieties.ts:73, :162, :188 |
| `mintOrderedSeedLot` / `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder` / `refugeOrderGate` | present | src/farmbench/engine/input-market.ts:431, :1233, :1291, :1114 |
| `relicense_seed` / `LICENCE_REQUIRED` | present | src/farmbench/tools/registry/inputs.ts:496, :523 |
| `realism/seed_skus.json` | stub | src/farmbench/catalog/data/realism/seed_skus.json:1-12 — finding F-01 |
| `order_input` / `plant_field` | present once each | src/farmbench/tools/registry/inputs.ts:140; field-work.ts:104 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98 |
| `inputMarketObservation` | present | src/farmbench/engine/input-market.ts:1379 |
| `buildObservation` | present | src/farmbench/engine/observe.ts:2170 |

Absent-symbol checks: no prompt-cited symbol is absent; `rankVarieties` exists but is advisory-only (F-03), and `seed_skus.json` exists but is a stub (F-01).

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact/CHANGELOG dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or seed/variety profitability claimed.
- No source, test, catalog, config or `lat.md/` file modified.
