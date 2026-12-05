# Stage 4 — Choice (route around contention)

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Enabling alternatives named in results: `schedule_delivery`, `haul_load`, `sell_spot`, `get_elevator_matrix` (lat `marketing-channels.md#Elevator and freight`) |
| Reachable | Partial | Other-destination routing works only where `receivingCapacityBu(dest) > npcBooked` (`logistics.ts:133-142` bands: processor 8000, coop/feed_mill 6000 > 5000 NPC; elevator/spot_elevator 5000 = NPC, so any positive load fails in-window) |
| Executed | Partial | `rankHaulDestinations:440-534` adds NPC occupancy share to `queuedBu` by distance (`:490-525`) — advisory ranking, gate is booking-time cap |
| Effective | Partial | `nextAvailableDay` search (`:1312-1326`) scans ≤8 days; days beyond the 7-day arena window report NPC=0, so "no contention" days are an artefact of slot horizon, not arena behaviour (F109-04) |
| Observable/recoverable | Pass | `SLOT_FULL` payload includes `nextAvailableDay`, `farmBookedBu`, `npcBookedBu`; observe elevator slice gives `availableUnits` + `enablingTool:'get_elevator_slots'` (`observe-views.ts:1430-1453`) |
| Settled/durable | Pass (source) | Successful booking mirrors `farmBookedUnits` onto slot (`logistics.ts:1353-1358` via `withFarmSlotReservation`) |
| Repeatable/economical | Partial | Agent is never permanently blocked (future window / larger buyer / `sell_spot` without scheduled haul remain), but the intended same-week elevator path is saturated by construction (F109-03) |

## Trace

`get_elevator_matrix`/`rankHaulDestinations` (read) → agent picks dest/day → `schedule_delivery` gate (`:1308-1341`) or `haul_load` booking (`:682-699`) → `createOperationWorkOrder('haul',…)` (`:734-739`) → settlement later via elevator ticket. Contractor alternative when pool full: `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` (`contractor-capacity.ts:425-430`) — but NPC share never enters that pool, so the contractor "choice" is illusory in the opposite direction (more capacity bookable than published).
