# Verification — `crop protection SKUs`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `spray_field` tool | tools/registry/field-work.ts:213 | public dispatcher | source-verified |
| `createSprayWorkOrder` | tools/registry/field-work.ts:270 | spray handler | source-verified |
| `applySprayWorkOrder` | engine/crop-operations.ts:970 | crop-completion.ts:1449 | source-verified |
| `resistanceFactorAfterSpray` | engine/application-constraints.ts:1527 | agronomy.ts:392, pests.ts:841, spatial-health :861 | source-verified |
| `CROP_PROTECTION_LABELS` / `labelRateExceeded` | tools/registry/field-work.ts:232,235 | spray handler | source-verified |
| `sprayThresholdBlock` / `duplicateSprayForField` | tools/registry/field-work.ts:226,251 | spray handler | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | tools/registry.ts:579,741,807,715 | dispatcher/export | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `runTick` | engine/tick.ts:80 | settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `scoreFarmRun` / `computeNav` | engine/scoring.ts:968,757 | NAV/scoring | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and citations.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none (no operator authorization).
- **historical:** prior reports rewritten from source; resistance/residue items confirmed resolved.

## Explicit non-claims

- No fixed-seed 365-day dispatcher run success claimed.
- No spray-SKU-attributable profitability claimed.
- No claim that a spray only emits a notice (it settles a work order).
- No claim that `standard` mode hard-blocks pollinator/bee-hazard exposure.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/varieties.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 2 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
