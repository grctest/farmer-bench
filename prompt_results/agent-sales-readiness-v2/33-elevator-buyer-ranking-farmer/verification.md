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

## Enhancement pass

Re-verified against current source: `rankHaulDestinations` term sources and capacity filter (`logistics.ts:442-536`), `settle_elevator` destination resolution and realized-price gate (`logistics.ts:1504-1539`), settlement queue construction (`logistics.ts:558-583`, `elevator.ts:1386-1418`), `haul_load` default destination (`logistics.ts:1025-1037`), `schedule_delivery` capacity check (`logistics.ts:1310-1343`), haul-completion `buyerId` stamping (`crop-haul.ts:651`), and competitor slot occupancy (`competitor-arena.ts:110-150`). The `rankHaulDestinations` callers are unchanged: `logistics.ts:840`, `1028`, `1526`, `markets-tool-sell-spot.ts:307`, plus `storage.ts:1473` (a fifth caller the original verification list missed).

Corrected: F33-1's reachability (elevator lots always come from a haul that stamps `buyerId`, so the no-`buyerId` scenario is latent; the reachable path is rank exclusion at settlement) and F33-2's scope (settlement subtracts the offered bushels; the ranking does not). Invalidated: none. New: NEW-01, NEW-02.

Could not be re-verified: any 365-day economic outcome or realized buyer routing. No dispatcher probe was authorized, so no runtime evidence was produced (runtime not re-probed).

Queries used in this pass: `rankHaulDestinations|elevatorBuyerAlternatives|unifiedReceivingQueue|competitorQueueBuForDay|destinationRealizedPriceCents|elevatorQueueThroughput|receivingDestinationCapacities|canonicalDeliveryDest`, `buyerId`, `unifiedQueueIdleCostCents|unifiedElevatorQueueBu|elevatorQueueCost`, `freightCostCents|queueIdleCostCents|PROVISIONAL_FREIGHT_CENTS_PER_KM|PROVISIONAL_ELEVATOR_DISTANCE_KM`, and reads of `logistics.ts`, `elevator.ts`, `crop-haul.ts`, `competitor-arena.ts`, `storage.ts` and `receiving.json`.

Evidence-class summary for the pass: source-verified for every material claim; 0 committed-artifact, 0 runtime-probed, 0 historical.
