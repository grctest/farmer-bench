# Verification - freezing line

## Fixed evidence setup

- Seed: 42; current ruleset; opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`; the brief's "standard diversified farm" is not a defined scenario id); horizon 365 days.
- Runtime: **not re-probed** (no authorised dispatcher probe; no `bun`/network).

## What was verified (source-verified)

- `PROCESSING_LINES.freezing` (`value-added-processing.ts:105-127`), `MAX_PROCESSING_LINES` (`:288`).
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
