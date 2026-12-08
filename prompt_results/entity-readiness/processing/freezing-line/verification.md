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

## Enhancement pass

Re-verified without a runtime probe. Re-checked against current source: (a) the `freezing` profile and register (`value-added-processing.ts:105-127,206-214`); (b) build/cap/idempotence ordering (`:542-616`); (c) batch costing and minting (`:619-915`), including the flower-only grade propagation at `:845-853`; (d) Night spoilage and the cash-neutral write-down (`:925-1000`); (e) disposal once-key (`:1003-1077`); (f) the finished-good gate (`:434-469`) at `sell_direct` (`market-channels.ts:809-827`), `sell_product` (`markets.ts:203-231`), specialty (`markets-specialty.ts:966-984`), market system (`market-system.ts:1475-1487`) and community (`community.ts:437-451`); (g) the direct book cap (`market-sale-paths.ts:674-701`); (h) the redirect (`tools/registry/value-added-processing.ts:129-132`); (i) the `packaged` schema/handler/engine path (`input-schema-fallbacks.ts:248,1038`; `tools/registry/value-added-processing.ts:115`; `value-added-processing.ts:750-752,799-805`); (j) the pending-expiry alert (`observe-alerts.ts:1961-2026`).

Could not re-verify: runtime dispatch, realised margins and payback (no probe). Fixed setup if a probe is later authorized: seed 42, current ruleset, opening scenario `standard`, horizon 365 days.

Grep/read queries used this pass: `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, `POSTHARVEST_LABOUR_CENTS_PER_MINUTE`, `finishedGoodPriceCentsPerKg`, `settledLotPriceCents`, `finishedGoodSaleGate`, `gradedLotSaleGate`, `PACKAGED_SHELF_LIFE_BONUS_DAYS`, `'packaged'`, `COMMON_TOOL_ARG_KEYS`, `VALUE_ADDED_PENDING_EXPIRY_DAYS`; direct reads of `value-added-processing.ts`, `postharvest.ts`, `market-sale-paths.ts`, `markets.ts`, `market-channels.ts`, `input-schema-fallbacks.ts`, `tools/registry/value-added-processing.ts`, `observe-alerts.ts`, `invariants-extra.ts`.

Evidence-class summary for this pass: source-verified for every disposition; committed-artifact, runtime-probed and historical: none.
