# Verification — `compost`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `AMENDMENT_PROFILES` | engine/soil-amendments.ts:25-62 | read by `applySoilAmendment` and factor helpers | source-verified |
| `applySoilAmendment` | engine/soil-amendments.ts:142 | `apply_soil_amendment` handler | source-verified |
| `amendmentUptakeFactor` / `amendmentWaterFactor` | soil-amendments.ts:342,358 | agronomy.ts:1253,1488; status tool | source-verified |
| `amendmentNitrogenCreditPerTick` | crop-nutrients.ts:38 | agronomy.ts:894 → `applyNutrientFlux` | source-verified |
| `amendmentNitrogenCredit` | soil-amendments.ts:372 | status tool only (registry/soil-amendments.ts:55) | source-verified |
| `amendmentAlerts` | soil-amendments.ts:251 | observe-views | source-verified |
| `recordPrepaidAmendment` | soil-amendments.ts:303 | crop-completion.ts (treated seed lot) | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` | tools/registry.ts:579,741,807 | dispatcher/export | source-verified |
| `availableToolsForState` / `findTool` | tools/registry.ts:715,675 | dispatcher.ts | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `validateToolArgs` / `normalizeToolArgKeys` | runner/tool-validation.ts:43, tools/registry-types.ts:357 | dispatcher path | source-verified |
| `runTick` | engine/tick.ts:80 | per-tick settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | amendment charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `scoreFarmRun` / `computeNav` | engine/scoring.ts:968,757 | NAV/scoring | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and line citations in this folder.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none. No dispatch, `bun test`, check chain or model call.
- **historical:** prior audit content treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of compost-attributable profitability for seed 1001 or any other seed.
- No claim that a catalog purchase is consumable by the application work order (it is not).
- No claim that a timing/window contrast exists beyond stacking and expiry.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/varieties.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 5 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
