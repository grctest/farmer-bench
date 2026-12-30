# Stage 9 — Specific duties: haul booking queues and contested slots

## Scope
Verify haul booking is a real queue with fair ordering and a capacity ceiling, NPC farms compete for the same slots, slot allocation reaches the ledger, queued hauls have an activation path and queue position/deadlines are observable.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Booking creates a same-day delivery reservation | `logistics.ts#schedule_delivery` | source-verified |
| `haul_load` requires a same-day booking covering bushels | `haul_load` (`bookedDeliveryBu`, `SLOT_REQUIRED`) | source-verified |
| `haul_load` creates a `haul_grain` work order and activates it | `haul_load` → `createOperationWorkOrder`, `activateOperationWorkOrder` | source-verified |
| Failed activation returns args without charging freight | `haul_load` early return (`activationArgs`) | source-verified |
| Capacity ceiling 5,000 bu/day per receiver | `receiving.json`, `receivingCapacityBu` | source-verified |
| NPCs compete for the same slot pool | `competitorQueueBuForDay` / `competitorElevatorQueueUnits` | source-verified |
| Fair FIFO ordering | `state.scheduled` array order filtered into bookings | source-verified |
| Queue position observable | `settle_elevator` `NOT_AT_ELEVATOR` (`queuePosition`, `workOrderStatus`), `get_elevator_slots` | source-verified |
| Queue idle cost charged at settlement | `elevatorQueueCost` → `queueCostCents` ledger posting | source-verified |
| Slot allocation reaches the ledger | haul completion `haulHandlingFeeCents` (storage/cash) + settlement `sellSpotLot` | source-verified |
| `get_elevator_matrix` publishes per-buyer remaining capacity | `receivingDestinationCapacities` | source-verified |

## Gate trace

- **Exposed:** `schedule_delivery`, `haul_load`, `settle_elevator`, `get_elevator_slots`, `get_elevator_matrix`.
- **Reachable:** book (phase M/A/E within morning/afternoon slot, capacity available) → haul → settle.
- **Executed:** the booking is consumed only after the work order is created and activated; the reservation mirrors onto the arena slot.
- **Effective:** capacity is finite; NPC occupancy reduces available bu; overbooking yields `SLOT_FULL` with `nextAvailableDay`.
- **Observable:** slot report + observation slice + `queuePosition` on pending hauls + alert when a haul order is proposed/queued.
- **Settled/durable:** freight, handling and settlement post to the ledger; slot reservation survives a daily refresh (EB-12 test).
- **Repeatable:** repeat cycle works.

### Caveat (not separately ranked)
NPC occupancy is a constant per-day roster pool derived from the competitor roster (`competitorQueueBuForAbsoluteDay` takes the absolute day but returns the roster pool), so the "contested queue" is static across days rather than a day-varying NPC schedule. Contention exists (capacity is shared), but it does not vary day to day.

## Verdict

**Functional.** Haul booking is a real capacity-bounded queue with an activation path, charges, and observable state; NPCs occupy the same capacity. Day-varying NPC scheduling is out of scope for the current model.
