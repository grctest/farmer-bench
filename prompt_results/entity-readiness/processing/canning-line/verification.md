# Verification - canning line

## Fixed evidence setup

- Seed: 42; current ruleset; opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`; the brief's "standard diversified farm" is not a defined scenario id); horizon 365 days.
- Runtime: **not re-probed** (no authorised dispatcher probe; no `bun`/network).

## What was verified (source-verified)

- `PROCESSING_LINES.canning` (`value-added-processing.ts:82-104`), `MAX_PROCESSING_LINES` (`:288`).
- Build/batch/spoilage/disposal/price/gate (`:542-616`, `:619-915`, `:925-1000`, `:1003-1077`, `:206-214`, `:434-469`).
- Outlet gate parity (`market-channels.ts:809-827`; `markets.ts:145-251`; `markets-specialty.ts:966-984`; `market-system.ts:1475-1487`; `community.ts:437-451`).
- Direct book-value cap (`market-sale-paths.ts:633-700`); register settlement (`markets.ts:942-950`).
- Redirect hint (`tools/registry/value-added-processing.ts:129-132`).
- Night caller (`labor-system.ts:500`); NAV (`scoring.ts:565-590`, `:618-640`); observation/alerts (`observe.ts:3501-3504`, `observe-alerts.ts:1961-2026`); invariants (`invariants-extra.ts:846-880`).

## What could not be verified

- Dispatcher routing and runtime outcomes.
- Realised profit/payback (no 365-day run).
- Actual raw produce value for a given seed (illustrative catalog-based value used and labelled).

## Commands / queries used

- `find`, `ls`, `wc -l`.
- `grep`/`grep -rn` patterns: `advanceProcessingNight|buildProcessingLine|processValueAddedBatch|get_value_added_status|finishedGoodSaleGate|finishedGoodPriceCentsPerKg`, `computeNav|structures|valueAdded`, `POSTHARVEST_LINES|POSTHARVEST_PROCESSING_WINDOW_DAYS`, `fallbackArgKeysFor|validationInputSchema|inputSchemaGenerated`, `milk`, `STARTING_CASH_CENTS`.
- Direct reads of the cited modules and `lat.md/crop-operations.md`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: the prompt's implementation notes (VF4, CF/PH).
- runtime-probed: none.
- historical: none relied on for current status.

## AGENTS.md checklist

No source or `lat.md/` files were modified, so no lat.md update was required. The `lat` CLI was not run (not installed; forbidden by the brief).

## Enhancement pass

Re-ran the audit against current source on the fixed setup (seed 42, current ruleset, `standard` canonical opening, 365-day horizon). Runtime was **not re-probed**.

### Re-verified (source-verified)

- `PROCESSING_LINES.canning` (`value-added-processing.ts:82-104`), `MAX_PROCESSING_LINES`/`MAX_PROCESSING_BATCHES` (`:288`, `:291`).
- Build/batch/Night/disposal/price/gate (`value-added-processing.ts:542-616`, `:619-915`, `:925-1000`, `:1003-1077`, `:206-214`, `:434-469`).
- Direct book cap (`market-sale-paths.ts:690`; `market-channels.ts:1054-1055`, `:1100-1135`), register settlement and 2× anti-mint cap (`markets.ts:215-231`; `engine/markets.ts:942-950`).
- Redirect hint (`tools/registry/value-added-processing.ts:129-132`).
- Gate parity at every outlet (`finishedGoodSaleGate` call sites: `market-channels.ts:810`, `markets.ts:203`, `markets-specialty.ts:967`, `market-system.ts:1476`, `community.ts:451`).
- Night caller (`labor-system.ts:500`); NAV (`scoring.ts:565-590`, `:618-640`); alerts (`observe-alerts.ts:1961-2026`); invariants (`invariants-extra.ts:846-880`); packaged (`input-schema-fallbacks.ts:245-250`, `:1038`).

### Found changed / corrected

- F-CANNING-04: no `lotId` support in the finished-good branch; `sell_direct` shares first-lot blocking.
- F-CANNING-10: `product_id`-only yields `VALIDATION_ERROR`, not a silent failure.
- New: NEW-01 labour-rate unit mismatch.
- Stale line reference: `availableToolsForState` is now at `src/farmbench/tools/registry.ts:866` (reports cited `:747-771`); the availability claim is unchanged.

### What could not be verified

- Dispatcher routing and runtime outcomes; realised profit/payback over a 365-day run.
- The actual raw produce lot value at a given seed (illustrative catalog-based value used and labelled).

### Queries used

- `grep`: `PROCESSING_LINES`, `finishedGoodSaleGate|gradedLotSaleGate`, `POSTHARVEST_PROCESSING_WINDOW_DAYS`, `POSTHARVEST_LINES`, `lotQualityPricingInputs|qualityAdjustedPriceCents|settledLotPriceCents`, `availableToolsForState`, `structureNavBasisCents`, `LABOUR_CENTS_PER_MINUTE|CENTS_PER_HOUR`, `"channel_type": "direct"`.
- `read`: `value-added-processing.ts`, `market-channels.ts`, `markets.ts`, `market-sale-paths.ts`, `direct-channels.ts`, `observe-alerts.ts`, `postharvest.ts`, `invariants-extra.ts`, `input-schema-fallbacks.ts`, `tools/registry/value-added-processing.ts`, `scoring.ts`, `labor-system.ts`, `catalog/data/markets/markets.json`, `lat.md/crop-operations.md`.

### Evidence-class summary

- source-verified: all re-checked findings and NEW-01.
- committed-artifact: the prompt's implementation notes (VF4, CF/PH) - VF4 contradicted by current source.
- runtime-probed: none.
- historical: none relied on for current status.
