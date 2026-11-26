# Stage 4 — Shared capacity, elevator slots and fatigue of capacity

This stage treats "fatigue" as capacity exhaustion and queueing of shared resources, and verifies that NPC farms (including `npc-hansen`) contest elevator slots with real, non-forgable limits.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| NPC `npc-hansen` owns shared elevator slots (ownerId=first competitor) | competitor observation / `get_competitor_arena` | arena gated in `createRun` (off in standard) | `elevatorSlots()` builds 7 daily slots, `bookedUnits=2000` (40% of 5000) | `createCompetitorSystem` regenerates slots each day | `state.competitors.elevatorSlots` when seeded; invariants check `bookedUnits <= capacityUnits` | observation `elevator.slots`; alert when fully booked | NPC NAV by behaviour bps | `engine/competitor-arena.ts#elevatorSlots:88`, `#createCompetitorSystem:134`, `observe-alerts.ts:1350` | source-verified (gap) |
| Player slots are capacity-checked and persisted | `sell_spot`/`haul_load`/`schedule_delivery` with `deliveryDay`, `destination`, `lotId`, `bushels` | logistics/market tools, phase `M/A/E` | `scheduleHaulBooking` checks `booked + bushels > ELEVATOR_DAILY_BU_CAP` and appends a `scheduled` delivery | none (booking synchronous) | `state.scheduled[]` with unique `DELIVERY-n` ids | `bookedDeliveryBu` and observation `elevator` | `buildSettlementTicket` prices the load | `tools/registry/logistics.ts#scheduleHaulBooking:418`, `#bookedDeliveryBu:357`, `#nextDeliveryId:403` | source-verified |
| NPC 35% contractor capacity and 6 machines are real limits | none (no tool consumes them) | n/a | `competitorState` stores but `createCompetitorSystem.run` ignores them | n/a | `state.competitors[].contractorCapacityPct/machineCount` validated as optional numbers | `contractor.npcContractorCapacityPct` observation | no settlement link | `engine/competitor-arena.ts#competitorState:65`, `#createCompetitorSystem.run:140` | source-verified (gap) |
| Standing or booking order affects access, not a free-for-all | no standing predicate in `scheduleHaulBooking` | n/a | NPC occupancy only feeds `unifiedReceivingQueue` → idle cost | n/a | n/a | n/a | n/a | `tools/registry/logistics.ts#unifiedReceivingQueue:376`, `elevator.ts#unifiedElevatorQueueBu:1046` | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** Elevator capacity is consumed through `sell_spot` with `scheduleHaul:true` (`markets-tool-sell-spot.ts#...` calls `scheduleHaulBooking` at line 241) and through logistics tools. `scheduleHaulBooking` reads `deliveryDay`, `fieldId`, and the `dest`/`bushels` passed by its caller. Slots are observed through `get_observation`/`elevator` and `get_competitor_arena` (foundation registry).

**Registration/availability predicate.** `scheduleHaulBooking` is a helper called from `sell_spot`/`haul_load` paths, not its own registry entry (consistent with the design note in `marketing-channels.md`). The competitor arena tick is installed in `createSession` only when `catalog.competitors` exists, but is inert unless `state.competitors` was seeded.

**Handler and engine mutation.** `scheduleHaulBooking` validates `deliveryDay` 1–365, computes `bookedDeliveryBu` for the canonical destination and day, rejects with `SLOT_FULL` if `booked + bushels > ELEVATOR_DAILY_BU_CAP` (5000), and appends a scheduled delivery with a collision-free id from `nextDeliveryId`. It does **not** subtract `competitorQueueBuForDay` (NPC occupancy), so a player can book 5000 bu on a day the NPC already holds 2000 bu.

**Scheduler/Night caller.** `createCompetitorSystem.run` refreshes `elevatorSlots` from the catalog each day with a constant 2000 bu booked by the first competitor (npc-hansen) and advances NAV/cash by behaviour-based bps. It never consumes or depletes `bookedUnits`; there is no `consumedUnits` field on `SharedElevatorSlotState`.

**Persisted state and invariants.** Farm bookings persist in `state.scheduled`; NPC slots in `state.competitors.elevatorSlots` when seeded. `invariants-advanced-systems.ts:613–623` bounds slots and checks `bookedUnits <= capacityUnits`. In standard runs neither exists.

**Observation/alert.** `observe-views.ts#...:895` projects elevator slots, `observe-alerts.ts:1350` fires an alert when a slot is fully booked. `buildObservation.contractor.npcContractorCapacityPct` sums NPC contractor capacities (observe-views.ts).

**Ledger/NAV settlement.** `elevator.ts#buildSettlementTicket:755` builds a visible line-item ticket; `elevatorSettlementWithReputation` applies `reputationTermsMultiplier` to the price. `unifiedElevatorQueueBu`/`unifiedQueueIdleCostCents` fold NPC occupancy into queue idle cost — an economic cost, not an access gate.

## Stage verdict

**Partially functional.** Player slots are capacity-checked, persisted and non-forgeable, and NPC slots are represented with a fixed owner (`npc-hansen`). But: (a) the NPC farm is absent in standard runs (NF-03); (b) its crew/machines/contractor/crop attributes are inert (NF-05); (c) NPC occupancy is not deducted from the player's available capacity and standing never gates access (NF-06). Real contestation of shared slots is therefore only a queue-cost proxy, not an enforced allocation.

Gates: Exposed partial; Reachable partial (NPC absent); Executed pass (player booking); Effective partial (NF-05/NF-06); Observable pass; Settled partial; Repeatable not probed.
