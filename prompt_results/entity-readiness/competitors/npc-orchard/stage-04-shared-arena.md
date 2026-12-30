# Stage 4 — Shared arena

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Scope: `shareArenaCapacity` makes the competitor's contractor and elevator use genuinely reduce the agent's available capacity.

## Evidence configuration

- Seed (for any follow-up): `orchard-audit-2026`
- Ruleset: `realism_v1`
- Opening scenario: `createRun({ seed: 'orchard-audit-2026' })`, standard opening catalog
- Horizon: 365 days / 1,460 ticks
- Runtime probe: not run

## Pass/fail gates

| Gate | Requirement | Current evidence | Result |
|---|---|---|---|
| Contractor capacity | Competitor contractor shares reduce the agent's bookable crew-days | `npcContractorSharePct` sums the roster; `contractorContext` passes that share to `contractorAdjustedRemainingPct`; `hire_contractor` uses `contractorAvailableCrewDays` before booking. `source-verified` | Pass |
| Elevator capacity | Competitor bookings reduce the agent's bookable elevator slots | `competitorElevatorQueueUnits` and `elevatorSlots` populate the shared slots; `schedule_delivery` and `scheduleHaulBooking` compare `booked + npcBooked + bushels` against capacity. `source-verified` | Pass |
| Shared market clearing | NPC acres and demand change the agent's realised market basis | `clearSharedMarket` is a pure, `projection: true` function called only by `get_competitors`; no market-system or settlement module calls it. `source-verified` | Fail (NO-09) |
| One capacity authority | All public surfaces quote the same remaining capacity | `get_shared_market`'s top-level `contractorCapacity` block omits `npcBookedSharePct` while its nested `contractor.weeks` block includes it. `source-verified` | Fail (NO-10) |
| Honest allocation | Per-owner elevator bookings reconcile to the shared pooled slot | `elevatorSlots` publishes raw per-owner shares (sum 6,000 bu) while the pooled `bookedUnits` is capped at 4,000 bu. `source-verified` | Fail (NO-12) |
| Destination isolation | Non-elevator deliveries do not consume or appear in the shared elevator slot | The daily refresh aggregates every `delivery` row without checking destination; one haul path calls `withFarmSlotReservation` without `dest`. `source-verified` | Fail (NO-13) |

## Complete trace

| Public tool / action | Catalog row | Handler | Engine mutation | Observation | Ledger / NAV effect | Exact source symbol(s) | Evidence class |
|---|---|---|---|---|---|---|---|
| `hire_contractor` | `npc-orchard` has 20% contractor capacity; roster sum is 120% | `hireContractorToolEntry` → `contractorContext` → `contractorAvailableCrewDays` → `contractorAdjustedRemainingPct` | Booking adds a contractor row to `state.scheduled`; a refused call returns `CONTRACTOR_UNAVAILABLE` | Result/refusal and later `get_contractor_market`/`get_competitors` expose remaining capacity | Booking charges the contractor rate and creates an obligation/ledger effect through the existing contractor path | `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext` (lines 166-184), `#hireContractorToolEntry` (lines 231-650), `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct` (lines 481-498), `#contractorAvailableCrewDays` (lines 504-517), `src/farmbench/engine/competitor-arena.ts#npcContractorSharePct` (lines 81-94) | `source-verified` |
| `schedule_delivery` / `haul_load` | Same row contributes to the shared elevator roster | `schedule_delivery`; `scheduleHaulBooking`; `competitorQueueBuForDay` | Accepted booking appends a `delivery` row and increments mirrored `farmBookedUnits`; over-capacity returns `SLOT_FULL` | `get_elevator_slots` and observation's `elevator` slice expose capacity, booked, farm booked and available units | A refused booking has no cash effect; a refused or accepted host channel does not itself create a market-price effect | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (lines 305-332), `#schedule_delivery` (lines 1368-1480), `#scheduleHaulBooking` (lines 650-844), `#withFarmSlotReservation` (lines 341-371) | `source-verified` |
| `get_shared_market` | Same row | `invokeE2` → `sharedMarketReport` | Read-only | Returns arena summary, competitor rows and contractor capacity blocks | Read-only | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` (lines 964-1067), `#invokeE2` (lines 1347-1375) | `source-verified` |
| `get_competitors` | Same row | `competitorsTool` → `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking` | Read-only | Returns `sharedCapacity`, `sharedMarketClearing`, `relativeNavRows`, per-service contractor rows | Read-only | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (lines 3061-3206), `src/farmbench/runner/competitors.ts#shareArenaCapacity` (lines 234-268), `#clearSharedMarket` (lines 172-216) | `source-verified` |
| `get_elevator_slots` | Same row | `invokeE2` → `elevatorSlotReport` | Read-only | Returns rolling slot rows, booked/capacity totals and available units | Read-only; the value is advisory to the booking gate | `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` (lines 1070-1094), `src/farmbench/engine/observe-views.ts` lines 2845-2904 | `source-verified` |

## Source-derived capacity arithmetic

For the shipped four-row roster, the contractor shares total 120% (35 + 20 + 55 + 10). With a farm base of 100%, `npcContractorSharePct` returns 120 / 220 = 54.55%, so `contractorAdjustedRemainingPct` multiplies the base capacity by 45.45%. Removing `npc-orchard` would leave 100% NPC share, giving 50% farm share; the orchard row therefore contributes the remaining 4.55 percentage points of contractor contention in the full roster.

For the elevator, the per-owner shares total 6,000 bu/day (1,750 + 1,000 + 2,750 + 500) and the farm reserve is `floor(5,000 / 5) = 1,000`, so `competitorElevatorQueueUnits` caps the pooled NPC booking at 4,000 bu/day. Removing the orchard row yields 5,000 owner bu and a reserve of 1,250, which raises the farm's remaining allowance from 1,000 to 1,250 bu/day. This is real volume contention, not a decorative display.

However, the shared-market half is not settlement-effective: `clearSharedMarket` returns `projection: true` and has no production caller outside `get_competitors`. No `sell_spot`, `settle_elevator`, `stepMarketPrices` or `createMarketSystem` path consumes its `totalNpcSupplyBu`, `localBasisCents` or `priceCents` (NO-09). Thus `npc-orchard`'s acres affect contractor and elevator gates but not the agent's realised grain basis.

## Result

The contractor gate and elevator gate are genuinely reduced by the competitor roster, but the shared market is only a read-only projection, one public contractor report disagrees with the live gate, and per-owner/farm-delivery slot accounting is inconsistent (NO-09, NO-10, NO-12, NO-13). **Stage 4 is partially functional.**

