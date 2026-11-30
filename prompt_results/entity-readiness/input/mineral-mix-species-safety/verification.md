# Verification — `mineral-mix / sheep-mineral`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `COPPER_MG_PER_KG_CATTLE_MINERAL` | engine/livestock-nutrition.ts:63 | `assessCopperPoisoning` | source-verified |
| `COPPER_TOXICITY_WITHDRAWAL_DAYS` | engine/livestock-nutrition.ts:75 | poisoning + `copperWithdrawalUntilDay` | source-verified |
| `assessCopperPoisoning` | engine/livestock-nutrition.ts:503 | followups tool:672, livestock-tick.ts:1086, observe | source-verified |
| `applyCopperPoisoning` | engine/livestock-nutrition.ts:681 | registry-livestock-followups.ts:679 | source-verified |
| `assessCopperRisk` | engine/livestock-nutrition.ts:615 | consultation, observe, read tools | source-verified |
| `assessFeedHazard` / feed refusal | livestock-ration.ts:336; registry-livestock.ts:545-567 | feed handler | source-verified |
| `livestockSaleGate` | engine/livestock-sale-gate.ts:290 | registry-livestock-sales.ts:320 + 4 sale tools | source-verified |
| `computeNav` | engine/scoring.ts:757 | NAV | source-verified |
| `order_input` / `placeInputOrder` / `deliverDueInputOrders` | input-market.ts:534,985 | purchase/delivery | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | tools/registry.ts:579,741,807,715 | dispatcher/export | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `runTick` | engine/tick.ts:80 | settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and citations.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none (no operator authorization).
- **historical:** prior reports treated as unverified.

## Explicit non-claims

- No fixed-seed 365-day dispatcher run success claimed.
- No mineral-attributable profitability claimed for any seed.
- No claim that the `allowHazard` override stamps withdrawal (it does not).
- No claim that copper content is catalog data (it is engine-only).

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 3 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
