# Verification — `lime`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `lime` catalog product (only soil amendment) | present | src/farmbench/catalog/data/products/soil_amendment.json:4-21 |
| `ProductCatalogSchema` / `loadProductCatalog` | present | src/farmbench/catalog/products.ts:177, :211 |
| `CROP_IDS` | present | src/farmbench/catalog/schemas.ts:43 |
| `apply_lime` | present once | src/farmbench/tools/registry/field-work.ts:377 |
| `createLimeWorkOrder` | present + caller | src/farmbench/tools/registry-work-order-lime.ts:21; field-work.ts:384 |
| `applyLimeWorkOrder` | present + caller | src/farmbench/engine/crop-operations.ts:377; crop-completion.ts:2361 |
| `applyLime` | present + callers | src/farmbench/engine/soil.ts:672; crop-operations.ts:436; spatial-nutrients-spray-health.ts:1142; registry-work-order-lime.ts:185 |
| `phQualityFactor` | present + callers | src/farmbench/engine/soil.ts:687; agronomy.ts:1403; nutrient-demand.ts:675 |
| `limeStaleStatus` | present + callers | src/farmbench/engine/soil-grading.ts:347; observe-alerts.ts:1806; observe.ts:1036; crop-completion.ts:1481 |
| `applied_pending_incorporation` / `incorporated` | present | src/farmbench/engine/crop-operations.ts:471-472, :1435, :1468; scheduler/zone-commit.ts:109-119; state/foundation-seams.ts:39-40 |
| `AMENDMENT_PROFILES` (engine-only, no lime) | present | src/farmbench/engine/soil-amendments.ts:14-51 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98; state/invariants-foundation.ts:72 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `order_input` / `placeInputOrder` / `deliverDueInputOrders` | present | src/farmbench/tools/registry/inputs.ts:140; engine/input-market.ts:488, :912 |
| `buildObservation` | present | src/farmbench/engine/observe.ts:2170 |

Absent-symbol checks: all prompt-cited symbols for lime are present. No `applySpray`-style absent symbol applies here.

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact and CHANGELOG are dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or lime profitability claimed; three-season payback explicitly not mature within horizon.
- No source, test, catalog, config or `lat.md/` file modified.
