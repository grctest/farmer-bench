# Verification — `seed-* / variety ids`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `seedRateSeedsPerAcre` / `seedPopulationForCrop` | catalog/seed-populations.ts:203,224 | plant order + population guide | source-verified |
| `varietiesForCrop` / `rankVarieties` / `rankVarietiesCanonical` | engine/varieties.ts:194,228,242 | ranking paths | source-verified |
| `seedLotPlantingEligibility` | engine/varieties.ts:338 | scheduler/activation | source-verified |
| `effectiveSeedsPerAcre` band check | registry-work-order-planting.ts:793-809 | plant order handler | source-verified |
| `get_seed_population_guide` | registry/w3-read-tools.ts:350 | public read tool | source-verified |
| `placeInputOrder` / `deliverDueInputOrders` | input-market.ts:534,985 | purchase/Night delivery | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `CROP_IDS` | catalog/schemas.ts:43 | catalog identity | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | tools/registry.ts:579,741,807,715 | dispatcher/export | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `runTick` | engine/tick.ts:80 | settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `scoreFarmRun` / `computeNav` | engine/scoring.ts:968,757 | NAV/scoring | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Count re-derivation (source-verified)

- `seed.json`: 17 `seed-*` SKUs.
- `varieties.json`: 13 variety rows.
- engine `VARIETIES`: 13 rows.
- `CROP_IDS`: 17 ids; uncovered by both variety sources: `pumpkin`, `dry_bean`, `barley`, `sugar_beet`, `cover_mix`.

## Claim classification summary

- **source-verified:** all stage facts, findings, counts and citations.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none (no operator authorization).
- **historical:** prior counts (15/9) treated as stale and corrected.

## Explicit non-claims

- No fixed-seed 365-day dispatcher run success claimed.
- No seed/variety-attributable profitability claimed for any seed.
- No claim that a generic planted/final population count is persisted (it is not).

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/varieties.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
