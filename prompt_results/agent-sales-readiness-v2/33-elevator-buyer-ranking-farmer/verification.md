# Verification

## Fixed evidence setup

- Seed: 42 (audit brief; prompt suggests `--seed 1`).
- Ruleset: current repository.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Nothing was executed. No dispatcher probe, no harness, no model provider. All claims are source-verified or (none here) committed-artifact.

## Verified (source-verified)

- `elevatorBuyerAlternatives` sorts by net revenue and is called from `rankHaulDestinations` (`engine/elevator.ts:617-696`, `tools/registry/logistics.ts:530`).
- `rankHaulDestinations` has four registry call sites (`logistics.ts:840`, `1028`, `1526`; `markets-tool-sell-spot.ts:307`).
- `elevatorQueueThroughput` feeds accepted/deferred/wait into ranking and settlement (`elevator.ts:577-614`).
- `createCompetitorSystem` refreshes slot occupancy (`competitor-arena.ts:172-178`, `259-327`), and `competitorQueueBuForDay` reads it (`logistics.ts:289-297`).
- Caller basis/price/premium are ignored at settlement and echoed in `ignoredArgs` (`logistics.ts:1543-1551`, `2049-2053`).
- Destination premium/basis reaches the paid price, and ticket net reconciles to posted cash (`logistics.ts:1930-1967`).

## Not verified

- Any 365-day economic outcome, buyer routing under a real run, or dispatcher success path. These require running the harness, which the brief forbids here.

## Queries used

`rg` patterns scoped to `src/farmbench`: `elevatorBuyerAlternatives|elevatorQueueThroughput|rankHaulDestinations|createCompetitorSystem`, `engineBuyerTermsOverrides|competitorQueueBuForDay|deriveBuyerTerms`, `name: 'haul_load'|name: 'settle_elevator'|name: 'get_elevator_matrix'`, `blacklistedBuyers`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
