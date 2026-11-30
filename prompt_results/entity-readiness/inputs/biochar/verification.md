# Verification — `biochar`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `AMENDMENT_PROFILES.biochar` | engine/soil-amendments.ts:35-43 | `applySoilAmendment` + factors | source-verified |
| `amendmentDurationDays` / `amendmentEndOrdinal` / `isActiveAmendment` | soil-amendments.ts:100,112,121 | apply, alerts, factors | source-verified |
| `applySoilAmendment` | soil-amendments.ts:142 | `apply_soil_amendment` handler | source-verified |
| `amendmentUptakeFactor` / `amendmentWaterFactor` | soil-amendments.ts:342,358 | agronomy.ts:1253,1488 | source-verified |
| `amendmentNitrogenCreditPerTick` | crop-nutrients.ts:38 | agronomy.ts:894 (no-op for biochar) | source-verified |
| `amendmentAlerts` | soil-amendments.ts:251 | observe-views | source-verified |
| `recordPrepaidAmendment` | soil-amendments.ts:303 | crop-completion.ts | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | tools/registry.ts:579,741,807,715 | dispatcher/export | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `runTick` | engine/tick.ts:80 | per-tick settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `scoreFarmRun` / `computeNav` | engine/scoring.ts:968,757 | NAV/scoring | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and citations.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none (no operator authorization).
- **historical:** prior audit content rewritten from source; long-duration expiry finding marked resolved.

## Explicit non-claims

- No fixed-seed 365-day dispatcher run success claimed.
- No biochar-attributable profitability claimed for any seed.
- No claim that a catalog purchase is consumable by the application work order.
- No claim of an out-of-window efficacy contrast.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/varieties.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
