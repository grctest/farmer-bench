# Verification - feed-mill receiving destination

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- `feed_mill` has its own receiving row at 6,000 bu/day (`src/farmbench/catalog/data/grain-handling/receiving.json:26-30`).
- Capacity and canonical keys come from the same band list (`src/farmbench/tools/registry/logistics.ts:120-126`, `238-246`).
- `feed_mill` has a 24 km haul distance (`logistics.ts:198-206`; also `src/farmbench/engine/crop-haul.ts:348-356`, `src/farmbench/engine/task-assignments.ts:279-289`).
- `receivingDestinationCapacities` lists all seven receiving keys including `feed_mill` (`logistics.ts:177-192`, `917-920`).
- `rankHaulDestinations` iterates market channels only and filters on remaining capacity (`:481-489`); `markets.json` has no `feed_mill` channel.
- `get_elevator_matrix` refuses a requested destination that is not ranked (`:849-864`).
- `schedule_delivery` accepts any destination string, canonicalizes it and enforces farm + NPC occupancy against the band (`:1312-1356`).
- `remainingReceivingBu` subtracts only farm bookings (`:154-169`), unlike the gate (`:688-689`, `:1354-1357`).
- A same-day booking is required and consumed once by the haul (`:1078-1096`, `1155-1177`).
- Elevator settlement is once-keyed by a state-derived ticket id (`:1441-1473`) and uses the pure `src/farmbench/engine/elevator.ts#buildSettlementTicket`.
- NAV sums the lot as inventory until settled (`src/farmbench/engine/scoring.ts:805-813`).

## Not verified

- Runtime routing of a second truck.
- Economic advantage of the feed mill.
- Whether a `feed_mill` channel row is planned elsewhere (no design doc states it).

## Queries used

- `grep` over `src/farmbench` for: `feed_mill`, `receivingBands`, `receivingCapacityBu`, `remainingReceivingBu`, `canonicalDeliveryDest`, `rankHaulDestinations`, `bookedDeliveryBu`, `competitorQueueBuForDay`, `SLOT_FULL`, `ELEVATOR_DAILY_BU_CAP`.
- Direct reads of `logistics.ts`, `receiving.json`, `markets.json`, `crop-haul.ts`, `task-assignments.ts`, `negotiation.ts`, `elevator.ts`, `scoring.ts`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | FM-01..FM-03 and the provenance half of FM-04 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

FM-04's economic claim is **needs-runtime**. The prompt note "L-02 `rankHaulDestinations` does not skip a zero-free-capacity receiver" is **stale**: current ranking filters on `remainingReceivingBu >= quantityBu` (`logistics.ts:487-488`).
