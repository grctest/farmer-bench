# Stage 4 - Shared arena

Fixed config: seed `audit-npc-orchard-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is not re-probed.

Question: does `shareArenaCapacity` (and the rest of the arena) make the competitor's contractor and elevator use genuinely reduce the agent's available capacity, and does the arena move market basis?

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking` in `src/farmbench/runner/competitors.ts`; `competitorQueueBuForDay` in `src/farmbench/tools/registry/logistics.ts`; `npcCapacityNavAdjustmentCents` in `src/farmbench/engine/scoring.ts` | source-verified | pass |
| Reachable | `get_competitors` calls all three runner helpers; `schedule_delivery` / `haul_load` / `sell_spot scheduleHaul` call the elevator queue; `scoreFarmRun` calls the NAV adjustment | source-verified | pass |
| Executed | Each path runs when its tool runs; no path throws for the default catalog | source-verified | pass |
| Effective - elevator | NPC booked is charged to every delivery band; the shared elevator is at 100% occupancy so within-window bookings are refused | source-verified (arithmetic) | partial (a gate exists, but saturated and mis-scoped) |
| Effective - contractor | Arena share is applied **only** in the `get_competitors` readout; `hire_contractor`/`bookContractor`/`customJobFieldEffect` never read it | source-verified | **fail** |
| Effective - market basis | `clearSharedMarket` output is returned by `get_competitors` and consumed by nothing; no market or settlement path reads the arena | source-verified | **fail** |
| Effective - broker | Broker capacity is not modelled at all (`brokerCapacityStatus` in the web client says so) | source-verified | **fail** |
| Effective - farm NAV | Slot occupancy books a -20 bps adjustment on both opening and terminal NAV | source-verified | partial (see NO-10) |
| Observable | `get_competitors` publishes capacity, clearing and relative rows; `get_elevator_slots` publishes slots | source-verified | pass |
| Settled | Farm reservations mirror bookings in the slot window; stale reservations survive (NO-11) | source-verified | partial |

## Full trace

| Step | Public surface | Catalog row | Handler / symbol | Engine mutation | Observation | Ledger / NAV effect | Evidence class |
|---|---|---|---|---|---|---|---|
| Elevator booking | `schedule_delivery` | all rows | `src/farmbench/tools/registry/logistics.ts#schedule_delivery` -> `competitorQueueBuForDay`, `receivingCapacityBu` | none on failure; on success adds `scheduled` delivery + `withFarmSlotReservation` | `SLOT_FULL` data (`npcBookedBu`, `capacityBu`) or `OK` item | none | source-verified |
| Elevator haul | `haul_load` | - | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` -> `bookedDeliveryBu`, `competitorQueueBuForDay`, `unifiedQueueIdleCostCents` | requires a same-day farm booking; charges freight/queue | queue wait and idle cost | cash: freight + idle cost | source-verified |
| Spot sale | `sell_spot` (`scheduleHaul: true`) | - | `logistics.ts#scheduleHaulBooking` (same gate) | as above | as above | as above | source-verified |
| Contractor hire | `hire_contractor` | - | `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` -> `contractor-capacity.ts#bookContractor` | reads `state.scheduled` contractor bookings only | week quote, `nextAvailableWeek` | cash: locked contractor cost | source-verified |
| Custom job | `settle_custom_job` (custom work) | - | `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` -> `bookContractor({ seed: 'farmbench', ... })` | no arena read; result `contractorCapacityPct` is data only | result data | cash: net job revenue | source-verified |
| Repair cover | `manage_shop` | - | `src/farmbench/engine/shop.ts#replacementPoolCrewDays` | reads `state.contractorCapacityPct` (never written) | quote | cash: hire fee | source-verified |
| Capacity readout | `get_competitors` | all rows | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` -> `shareArenaCapacity` | none (read-only) | `sharedCapacity`, `contractorCapacity[].remainingCapacityPct = round(quote * farmShare/100)` | none | source-verified |
| Market clearing | `get_competitors` | all rows | `advanced-systems.ts#competitorsTool` -> `clearSharedMarket` | none | `sharedMarketClearing` (`totalNpcSupplyBu`, `localBasisCents`, `priceCents`, `farmAllocationBu`) | none | source-verified |
| Shared market tool | `get_shared_market` | all rows | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | none | `contractorSource: 'npc_arena'` + seeded-market quotes | none | source-verified |
| NAV adjustment | scoring (`scoreFarmRun`) | - | `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` -> `withNpcCapacityAdjustment` | writes into the score breakdown `environmentalQuality` bucket and `total` | score card / leaderboard row | farm NAV: `-round(NAV*20/10000)` on every basis | source-verified |

## Source-derived arithmetic (default catalog)

Elevator occupancy per slot:

| Owner | Contractor % | Booked units |
|---|---|---|
| npc-hansen | 35 | 1,750 |
| npc-orchard | 20 | 1,000 |
| npc-prairie | 55 | 2,750 |
| npc-willow | 10 | 500 |
| **Total** | **120** | **6,000 -> capped 5,000** |

- Per slot `bookedUnits = min(5000, 6000) = 5000`; 7 slots -> 35,000 capacity and 35,000 booked.
- **Removing `npc-orchard`: 5,000 -> still capped at 5,000.** Its elevator demand has zero marginal effect.
- `spot_elevator`/`elevator` receiving capacity is 5,000 bu/day (`grain-handling/receiving.json`), so the farm's free capacity is 0 and `schedule_delivery` returns `SLOT_FULL` for any positive quantity within the 7-day window.
- The same 5,000 NPC queue is subtracted from **every** buyer band - `coop_contract` (6,000), `processor` (8,000), `feed_mill` (6,000), `food_hub` (4,000), `direct_csa` (2,000) - although the NPCs deliver only to the one shared elevator id. `food_hub` and `direct_csa` are fully blocked, the others lose 5,000 bu/day of headroom.
- The next-available-day search can land on day+8, just outside the 7-day window, where `npcBooked` is 0. The elevator is therefore not absolutely unusable, but the whole current window is.
- Committed tests expect `schedule_delivery` with 100 bu (`tests/unit/contractmarket-fixes-elevator-slots.test.ts`, `tests/unit/entity-readiness/workers-elevator-buyer.test.ts`) and 2,500 bu (`workers-neighbour-farmer.test.ts` NF-06) to return `OK` while NPC occupancy is positive, while `tests/standing-pricing.test.ts` asserts `bookedUnits === 5000`. Those expectations cannot all hold under the current pooled-cap arithmetic; the discrepancy is recorded as committed-artifact evidence, not resolved by running tests (NO-07).

Contractor share: farm base is `state.contractorCapacityPct ?? 100`. No engine writer ever sets `state.contractorCapacityPct` (only reads and result payloads reference it), so the base is always 100 in a run: farm share = 100/(100+120) = **45.45%** (50% without the orchard). This number reaches only the `get_competitors` display; `get_shared_market` prints the unshared seeded-market quotes while still labelling `contractorSource: 'npc_arena'`.

Market clearing: `totalNpcSupplyBu = round(2000 ac * 0.12) = 240 bu/day` (218 without the orchard). At farm supply 10,000 bu and base price 500c the basis impact is `min(5, 10240/10000*0.5) = 0.512%`, i.e. -3c; without the orchard it is also -3c after rounding. The orchard's marginal basis effect is zero at this resolution, and none of it is applied to a real quote anyway.

NAV adjustment: occupancy = 35,000/35,000 = 1 -> 20 bps -> `-round(NAV*0.002)` on opening and terminal, both bases. With the committed opening NAV 35,110,638c that is -70,221c. Because the same factor applies at both ends, profit is scaled by 0.998 rather than charged a cost.

## Notes

- The elevator gate is real but saturated and destination-blind (NO-07); the contractor share and market clearing are readouts only (NO-08, NO-09); the NAV adjustment is constant and missing from the producer registry (NO-10); the reservation mirror drifts (NO-11); the declared opt-out `CreateRunOptions.competitors` is ignored (NO-12); slot `ownerId` is a rotation label (NO-13).
- The web client states broker capacity is not modelled, and the basis panel prints `BASIS_ATTRIBUTION_NOTE` ("Attribution not reported...").
- No ledger entry is posted by the arena itself. The only cash effects near the arena are ordinary logistics/contractor charges that the arena gates or prices.

**Verdict: Partially functional.** The elevator gate and the NAV adjustment are effective (though saturated / constant); contractor, labour, market basis and broker capacity are not.
