# Stage 3 — Contention

Claim class: source-verified; arithmetic source-derived.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_competitors` publishes `sharedCapacity`, `sharedMarketClearing`, `contractorCapacity[].remainingCapacityPct` |
| Reachable | Pass | Same handler (`advanced-systems.ts:2441-2529`) |
| Executed | **Fail (contractor)** | `hire_contractor` capacity via `contractorContext` (`tools/registry/machinery/hire-contractor.ts:132-141`) = farm `bookedCrewDaysForWeek` + counterparty score only; `bookContractor` (`engine/contractor-capacity.ts:354-431`) never receives NPC share. `shareArenaCapacity` (`runner/competitors.ts:226-260`) is called only in the readout (`advanced-systems.ts:2441`) — F109-01 |
| Effective | **Partial** | Elevator: `competitorQueueBuForDay` (`tools/registry/logistics.ts:287-295`) subtracted in `schedule_delivery` gate `:1309-1311` and haul booking `:683-685`, plus queue cost `:477,568`. Contractor: no. Basis: `clearSharedMarket.localBasisCents` (`runner/competitors.ts:190-193`) computed only in readout `:2463-2468`, never in sale pricing — F109-05 |
| Observable/recoverable | Partial | `SLOT_FULL` returns `npcBookedBu/booked/capacityBu/nextAvailableDay` (`logistics.ts:1327-1340`); contractor readout reduces % but booking ignores it (agent told less capacity than bookable) |
| Settled/durable | Partial | Farm slot mirror `withFarmSlotReservation:304-325`; NPC booking is constant 5,000/day (pct sum 120 capped) subtracted at **every** destination simultaneously — F109-03 |
| Repeatable/economical | Fail | Same NPC bu fills all buyers (5000/6000/8000… bu/day, `catalog/.../receiving.json`) at once; beyond the 7-day slot window / across years queue reads 0 — F109-04 |

## Trace

Tool `hire_contractor` (registry machinery, `available: externalLaborAllowed`) → `contractorWeekQuote` (seeded regional, `contractor-capacity.ts:311-344`) → `contractorAdjustedRemainingPct(quote,{bookedCrewDays,contractorScore})` (`:440-453`) → `bookContractor` physical-free cap (`:388-396`). No `state.competitors` read anywhere in that chain (grep-verified). Elevator chain: `schedule_delivery`/`haul_load` → `competitorQueueBuForDay(state,dueDay)` (day-of-year only, no year) → `SLOT_FULL` before any ledger write. Basis chain stops at readout object; `sellSpotLot`/settlement pricing does not import `clearSharedMarket` (grep: only `advanced-systems.ts` + validity re-export).
