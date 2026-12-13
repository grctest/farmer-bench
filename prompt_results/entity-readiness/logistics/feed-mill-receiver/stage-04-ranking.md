# Stage 4 - Ranking

`rankHaulDestinations` must prefer an open receiver by distance and net revenue so a second truck is not stranded.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Candidates are market channels | Pass | source-verified | `logistics.ts:481-489` filters `context.catalog.markets.channels` by crop |
| `feed_mill` is a candidate | **Fail** | source-verified | `markets.json` has no `feed_mill` channel (only spot_elevator, coop_contract, direct_local, direct_csa, florist_direct, flower_cull, oil_crush, food_hub, cover_mix_service), so it can never be ranked |
| Zero-free-capacity receiver is skipped | Pass | source-verified | `remainingReceivingBu(...) >= quantityBu` filter (`:487-488`). This corrects the stale note that ranking did not skip a full receiver |
| Distance is priced | Pass | source-verified | `haulDistanceKm` (`:213-228`), `freightCostCents` (`:1097-1099`), passed to the ranking (`:531-536`) |
| Net revenue orders the offers | Pass | source-verified | `elevatorBuyerAlternatives` (`:531-536`) over terms, drying, discount and queue fields (`:490-529`) |
| Queue includes competitor pressure | Pass (in ranking) | source-verified | `occupancyShare` added to `queuedBu` (`:494-528`) |
| Ranking agrees with the booking gate | Partial | source-verified | Ranking's capacity filter ignores NPC occupancy while the gate enforces it (see stage 3), so the top-ranked buyer can return `SLOT_FULL` |

## Full trace

- **Public tool:** `get_elevator_matrix`, `haul_load`, `sell_spot` scheduling.
- **Handler:** `rankHaulDestinations` (`:443-537`); matrix (`:842-848`).
- **Mutation:** none (read).
- **Night caller:** none.
- **Observation:** `destinations[]` with `netRevenueCents`, `remainingCapacityBu`, `transportCostCents` (`:923-941`).
- **Ledger effect:** none.
- **Source symbols:** `rankHaulDestinations`, `elevatorBuyerAlternatives`, `competitorQueueBuForDay`.
- **Evidence class:** source-verified.

## Analysis

Ranking is a real net-revenue decision with distance, drying, discounts, premiums and queue cost, and it does skip receivers whose *farm-visible* capacity is exhausted. The feed mill is excluded because it has no channel row, and the capacity filter is blind to the rival occupancy the gate enforces, so "open" is not reliable.

## Stage findings

- **FM-01 (Medium):** `feed_mill` cannot be ranked.
- **FM-02 (Medium):** ranking can prefer a receiver that is full once rival slots count.
