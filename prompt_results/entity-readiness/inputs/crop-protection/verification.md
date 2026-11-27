# Verification — `crop protection SKUs`

## Symbol grep ledger (all source-verified by direct grep of current `src/`)

| Symbol / artifact | Result | Location |
|---|---|---|
| `crop_protection.json` 5 SKUs | present | src/farmbench/catalog/data/products/crop_protection.json:4-55 |
| `ProductCatalogSchema` / `loadProductCatalog` / `CROP_IDS` | present | src/farmbench/catalog/products.ts:177, :211; schemas.ts:43 |
| `applySpray` (standalone) | **absent** | no definition; real symbols below — finding F-04 |
| `applySprayWorkOrder` | present + caller | src/farmbench/engine/crop-operations.ts:965; crop-completion.ts:2364 |
| `applySprayWorkOrderCore` | present | src/farmbench/engine/crop-operations.ts:532 |
| `applySprayLabelChecks` | present + caller | src/farmbench/tools/work-order-label-checks.ts:91; registry-work-orders.ts:1593 |
| `applySprayToZones` (realism_v1) | present | src/farmbench/engine/spatial-nutrients-spray-health.ts:812 |
| `checkStandardSprayBlocks` | present + caller | src/farmbench/tools/work-order-label-checks.ts; registry-work-orders.ts:1571 |
| `resistanceFactorAfterSpray` | present + callers | src/farmbench/engine/application-constraints.ts:1432; agronomy.ts:323; pests.ts:677; spatial-nutrients-spray-health.ts:861 |
| `fieldMoaResistance` hard-coded flags | present | src/farmbench/engine/agronomy.ts:318-328 — finding F-01 |
| `decayHerbicideCarryover` | present | src/farmbench/engine/soil.ts:1206 |
| `createSprayWorkOrder` | present + caller | src/farmbench/tools/registry-work-orders.ts:1337; field-work.ts:134 |
| `spray_field` / `order_input` / `scout_field` | present once each | src/farmbench/tools/registry/field-work.ts:134, :403; inputs.ts:140 |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | present | src/farmbench/tools/registry.ts:401, :541, :607, :519 |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | present | src/farmbench/runner/tool-validation.ts:39; tools/registry-types.ts:311; runner/dispatcher.ts:805 |
| `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | present | src/farmbench/engine/tick.ts:80; ledger.ts:141; scoring.ts:930; state/invariants.ts:98 |
| `get_spray_stop_status` / withdrawal readouts | present | src/farmbench/engine/observe.ts:335, :810, :880, :898 |
| `buildObservation` | present | src/farmbench/engine/observe.ts:2170 |

Absent-symbol checks: standalone `applySpray` absent (finding F-04). All other prompt-cited symbols present.

## Evidence classes used

- **source-verified** — all wiring/authority/state claims from direct grep of current `src/`.
- **committed-artifact** — reference artifact/CHANGELOG dated evidence only.
- **runtime-probed** — none. No dispatcher probe, `bun test`, full check chain or live provider.
- **historical** — none used as proof.

## Execution limits and non-claims

- Persona seed 1001 / standard / canonical opening / 365 days is an analytical frame, not a run.
- No runtime success, terminal-state arrival or SKU profitability claimed.
- No source, test, catalog, config or `lat.md/` file modified.
