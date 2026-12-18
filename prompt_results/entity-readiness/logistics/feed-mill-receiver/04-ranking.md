# Stage 4: Ranking

**Stage verdict: Partially functional** — ranking and distance are live, but the feed mill cannot be ranked and the free-capacity filter can mislead. Evidence class: **source-verified** / **committed-artifact**. No runtime probe was performed.

Entity-specific question: does `rankHaulDestinations` prefer an open receiver by distance and net revenue so a second truck is not stranded?

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | PASS | `get_elevator_matrix` exposes `destinations[]`, `rankedBuyerId`, `rankingBypassed`, `queueWaitHours`, `queueIdleCostCents` and `receivingDestinations[]` (source-verified). |
| Reachable | PASS | Ranking is called from `get_elevator_matrix`, `haul_load`, `settle_elevator` and `sell_spot` delivery preflight; all are live registered tools (source-verified). |
| Executed | PASS | `rankHaulDestinations` builds buyer terms, applies distance/freight and delegates ordering to `elevatorBuyerAlternatives` (source-verified). |
| Effective | **FAIL (partial)** | The candidate set is `catalog.markets.channels`, which has **no `feed_mill` row**, so the feed mill is never ranked even though `schedule_delivery dest=feed_mill` accepts it (`FM-NO-MATRIX-ROW`). Its distance is a hard-coded provisional 24 km, never disclosed in a ranked row (source-verified / committed-artifact). |
| Observable and recoverable | **FAIL (partial)** | `get_elevator_matrix` validates a caller `dest` against ranked offers only, so an agent cannot select `feed_mill` there; the capacity filter uses `remainingReceivingBu` (NPC-free), so a top-ranked "open" receiver can still be refused `SLOT_FULL` at booking (`FM-RIVAL-OCCUPANCY`) (source-verified). |
| Settled and durable | PASS | Ranking is a pure read; no mutation. A chosen dest is persisted on the booking (`rankedBuyerId`) and the hauled lot (`buyerId`) (source-verified). |
| Repeatable and economical | NOT VERIFIED (no probe) | Net-revenue ordering is source-verified; no fixed-seed second-truck run was re-probed. |

## Complete trace

| Field | Value |
|---|---|
| Public tool | `get_elevator_matrix`, `haul_load`, `settle_elevator`, `sell_spot` (`scheduleHaul` preflight) |
| Handler | `getElevatorMatrix.invoke`, `haul_load.invoke`, `settle_elevator.invoke`, `markets-tool-sell-spot` preflight |
| Mutation | None in the ranker; chosen dest persisted on `state.scheduled[].rankedBuyerId` and hauled lot `buyerId` |
| Night caller | `crop-completion.ts#applyHaulWorkOrder` stamps `buyerId: effectData.dest` on the received lot so settlement can re-read the ranked dest |
| Observation | `destinations[]` with `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `remainingCapacityBu`; `rankedBuyerId`, `rankingBypassed` |
| Ledger effect | None at ranking; freight at `haul_load`, queue-idle and proceeds at `settle_elevator` |
| Exact source symbols | `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (lines 432–526), `#haulDistanceKm` (line 210), `#HAUL_DISTANCE_KM` (`feed_mill: 24`, line 200), `#deriveBuyerTerms` (line 355), `#BUYER_BASIS_CENTS_PER_STANDING_POINT` (line 348), `getElevatorMatrix.invoke` (lines 799–934); `src/farmbench/catalog/data/markets/markets.json#channels` (no `feed_mill` row) |
| Evidence class | source-verified + committed-artifact |

## Entity-specific checks

- Candidate enumeration is `context?.catalog?.markets.channels` filtered by crop/premium eligibility and `remainingReceivingBu >= quantityBu` (lines 470–478). `feed_mill` is absent from `markets.json#channels`, so it can never enter `destinations[]` — **FAIL** (`FM-NO-MATRIX-ROW`, source-verified/committed-artifact).
- `get_elevator_matrix`'s `dest` argument is accepted only if it matches a ranked offer (lines 845–854), so an agent cannot choose `feed_mill` through the matrix even though `schedule_delivery` and `settle_elevator` accept it — **FAIL** (source-verified).
- `haulDistanceKm('feed_mill')` returns the provisional `24` km constant (line 200); no catalog row supplies it, so distance is not a disclosed, catalog-backed band — **PARTIAL**, folded into `FM-NO-MATRIX-ROW` (source-verified).
- Open-receiver preference is source-verified: buyer terms vary by catalog premium and state-derived standing/basis (`deriveBuyerTerms`, `BUYER_BASIS_CENTS_PER_STANDING_POINT`), distance and freight (`PROVISIONAL_FREIGHT_CENTS_PER_KM * loads`), and ordering by `elevatorBuyerAlternatives` net revenue — but the NPC-free `remainingReceivingBu` filter can still strand a second truck via `SLOT_FULL` (`FM-RIVAL-OCCUPANCY`) — **PARTIAL** (source-verified).
- Settlement for a feed-mill hauled lot still works: `destinationRealizedPriceCents` falls back to "no premium/basis" when no offer matches (elevator.ts lines 1283–1298), so `settle_elevator dest=feed_mill` posts cash without a channel premium — economic consequence of `FM-NO-MATRIX-ROW`, not a separate finding.

## Findings

- `FM-NO-MATRIX-ROW` — **Medium** — `feed_mill` has no market-channel row, so `get_elevator_matrix` cannot rank it (Open).
- `FM-RIVAL-OCCUPANCY` — **Medium** — the NPC-free capacity filter lets ranking prefer a receiver the booking gate rejects with `SLOT_FULL` (Open; same root cause as stage 3).

Back to the [pack index](README.md).
