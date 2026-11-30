# Verification — `tmr-ration`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `SPECIES_RATIONS` / `RATION_PRODUCTS` | engine/livestock-ration.ts:57,20 | ration evaluation | source-verified |
| `TMR_COMPONENTS` | engine/livestock-ration.ts:97 | `evaluateRation` dairy branch | source-verified |
| `evaluateRation` | engine/livestock-ration.ts:194 | registry-livestock.ts:501, livestock-husbandry.ts:290, nutrition.ts:958 | source-verified |
| persisted mix authority | tools/livestock/registry-livestock.ts:469-475,738 | feeding handler | source-verified |
| `dailyGainCeilingKg` | engine/livestock-growth.ts:180 | growth path | source-verified |
| `deriveMilkComponents` | engine/dairy-operations.ts:577 | livestock-tick.ts:1355, sales, cohort | source-verified |
| 7-day TMR top-dress | registry-livestock.ts:705-759; livestock-tick-helpers.ts:534-539 | milk multiplier | source-verified |
| `rationSwitchPenalty` / `RATION_TRANSITION_DAYS` | livestock-ration.ts:380,374 | livestock-husbandry.ts:372 | source-verified |
| `computeNav` | engine/scoring.ts:757 | NAV | source-verified |
| `order_input` / `placeInputOrder` / `deliverDueInputOrders` | input-market.ts:534,985 | purchase/delivery | source-verified |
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
- No TMR-attributable profitability claimed for any seed.
- No claim that an incomplete ration is hard-refused (it is priced).
- No claim that milk fat/protein respond to ration (only volume does).

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-growth.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/scoring.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
