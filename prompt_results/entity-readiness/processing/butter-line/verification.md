# Verification - butter line

## Fixed evidence setup

- Seed: 42; current ruleset; opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`; the brief's "standard diversified farm" is not a defined scenario id); horizon 365 days.
- Runtime: **not re-probed** (no authorised dispatcher probe; no `bun`/network).

## What was verified (source-verified)

- `PROCESSING_LINES.butter` (`value-added-processing.ts:69-81`), `MAX_PROCESSING_LINES` (`:288`).
- Build, batch, spoilage, disposal, price register and gate (`:542-616`, `:619-915`, `:925-1000`, `:1003-1077`, `:206-214`, `:434-469`).
- Outlets and gate parity (`market-channels.ts:809-827`; `markets.ts:145-251`; `markets-specialty.ts:966-984`; `market-system.ts:1475-1487`; `community.ts:437-451`).
- Direct book-value cap (`market-sale-paths.ts:633-700`); spot register settlement (`markets.ts:942-950`).
- Night caller (`labor-system.ts:500`); NAV (`scoring.ts:565-590`, `:618-640`); observation/alerts (`observe.ts:3501-3504`, `observe-alerts.ts:1961-2026`); invariants (`invariants-extra.ts:846-880`).

## What could not be verified

- Dispatcher routing and runtime outcomes.
- Realised profit/payback (no 365-day run).
- Actual raw milk lot value for a given seed (illustrative catalog-based value used and labelled).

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

Re-ran the audit against current source on the fixed setup (seed 42, current ruleset, `standard` canonical opening, 365-day horizon). Runtime was **not re-probed** (no dispatcher probe authorised; no `bun`/network).

### Re-verified (source-verified)

- `PROCESSING_LINES.butter` profile and `MAX_PROCESSING_LINES`/`MAX_PROCESSING_BATCHES` (`src/farmbench/engine/value-added-processing.ts:55-196`, `:288`, `:291`).
- Build, batch, Night spoilage, disposal, register and gate (`value-added-processing.ts:542-616`, `:619-915`, `:925-1000`, `:1003-1077`, `:206-214`, `:434-469`).
- Direct book-value cap and its arithmetic: `src/farmbench/engine/market-sale-paths.ts:690`; `src/farmbench/tools/registry/market-channels.ts:1054-1055`, `:1100-1135`; milk catalog value 42 ¢/lb (`src/farmbench/catalog/data/products/livestock.json:67-81`).
- `sell_product` lot selection, gate and error data (`src/farmbench/tools/registry/markets.ts:170-175`, `:203-214`, `:844-867`).
- Night caller (`src/farmbench/engine/labor-system.ts:500`); NAV structures/inventory (`src/farmbench/engine/scoring.ts:565-590`, `:618-640`); alerts (`src/farmbench/engine/observe-alerts.ts:1961-2026`); invariants (`src/farmbench/engine/state/invariants-extra.ts:846-880`); packaged schema/handler (`src/farmbench/tools/input-schema-fallbacks.ts:245-250`, `:1038`; `src/farmbench/tools/registry/value-added-processing.ts:115`).
- Design intent for outlet pricing: `lat.md/crop-operations.md:98`.

### Found changed / corrected

- F-BUTTER-02: `sellFinishedGoodLot` has no `lotId` argument at all; `sell_direct` shares the first-lot selection.
- F-BUTTER-08: `product_id`-only fails with a `VALIDATION_ERROR` (`channel does not accept this crop`), not silently.
- New: NEW-01 labour rate unit mismatch (constant per minute, formula divides by 60); NEW-02 wrong enabling tool for `EXPIRED_PRODUCT` at `sell_direct`.
- Stale line reference: `availableToolsForState` is now at `src/farmbench/tools/registry.ts:866` (reports cited `:747-771`), and `sell_product` availability is decided at `:870-888`. Claim unchanged.

### What could not be verified

- Dispatcher routing and any runtime outcome; realised profit/payback over a 365-day run.
- The actual milk lot value at a given seed (catalog 42 ¢/lb used as the reference; the finding's direction is robust to it because the processing cost dominates the book value for butter).

### Queries used

- `grep`: `PROCESSING_LINES`, `finishedGoodSaleGate|gradedLotSaleGate`, `POSTHARVEST_PROCESSING_WINDOW_DAYS`, `POSTHARVEST_LINES`, `lotQualityPricingInputs|qualityAdjustedPriceCents|settledLotPriceCents`, `availableToolsForState`, `structureNavBasisCents`, `LABOUR_CENTS_PER_MINUTE|CENTS_PER_HOUR`, `'milk'` in catalog products, `"channel_type": "direct"` in the markets catalog.
- `read`: `value-added-processing.ts`, relevant ranges of `market-channels.ts`, `markets.ts`, `market-sale-paths.ts`, `direct-channels.ts`, `observe-alerts.ts`, `postharvest.ts`, `invariants-extra.ts`, `input-schema-fallbacks.ts`, `tools/registry/value-added-processing.ts`, `scoring.ts`, `labor-system.ts`, `observe.ts`, `catalog/data/products/livestock.json`, `catalog/data/markets/markets.json`, `lat.md/crop-operations.md`.

### Evidence-class summary

- source-verified: all re-checked findings and the two new findings.
- committed-artifact: the prompt's implementation notes (VF4, CF/PH) - VF4 contradicted by current source.
- runtime-probed: none.
- historical: none relied on for current status.
