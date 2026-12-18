# Stage 9 — Specific duties: haul booking queues and contested slots

**Gate:** haul booking is a real queue with fair ordering and a capacity ceiling; NPC farms compete for the same slots; slot allocation reaches the ledger through `buildSettlementTicket`; a queued haul has an actionable activation path; queue position and deadlines are observable.

**Assessment: Functional with drift** — queue, capacity, NPC contention and activation are live; per-day NPC booking is coarse and slot reads disagree (ELEV-L2).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Real queue + capacity ceiling | `schedule_delivery`/`scheduleHaulBooking` check `booked + npc + bushels <= capacityBu` → `SLOT_FULL` + `nextAvailableDay` (logistics.ts:676–693, `:1346–1377`); `ELEVATOR_DAILY_BU_CAP = 5000` (`:111`) | source-verified |
| NPC competition | `competitor-arena.ts#elevatorSlots` 7 daily slots with `ownerId`; `competitorQueueBuForDay` (logistics.ts:283); `unifiedElevatorQueueBu` (elevator.ts:1350) sums farm + NPC queue | source-verified |
| Allocation reaches ticket via `buildSettlementTicket` | `settle_elevator` includes `queueCostCents` from `unifiedReceivingQueue` in the ticket (`:1965–2001`); `DEFERRED` when `deferredOfferedBu > 0` (`:1621–1635`) | source-verified |
| Actionable activation | `haul_load` creates a work order and calls `activateOperationWorkOrder`, returning `activationCode`, `workOrderId`, `enablingTool: activate_work_order` (`:1182–1290`); activation failure keeps the booking unconsumed | source-verified |
| Queue position / deadlines observable | `get_elevator_matrix` reports `queueWaitHours`, `queueIdleCostCents`, `farmBookedBu`, `npcBookedBu`, `queuedBu`, `acceptedTodayBu`, `deferredBu`, `remainingCapacityBu`; `NOT_AT_ELEVATOR` result includes `queuePosition` (`:1517–1530`); `observe-alerts.ts:2979` haul alerts | source-verified |
| Coarse/disagreeing slots | `elevatorSlots` assigns same `bookedUnits` to all 7 days; two reads compute `availableUnits` differently | source-verified → **ELEV-L2** |

## Complete trace

- **Public tool/action + schema:** `schedule_delivery`, `haul_load`, `activate_work_order`, `get_elevator_slots`, `get_elevator_matrix`, `settle_elevator`.
- **Registration / availability predicate:** booking/haul `M/A/E`; reads `*`; capacity enforced in handler, not in `availableToolsForState`.
- **Handler:** `scheduleHaulBooking` and `schedule_delivery.invoke` create `state.scheduled` delivery rows with `rankedBuyerId`; `haul_load.invoke` finds a covering same-day booking, consumes it only after work-order creation, posts freight, activates resources; `settle_elevator` prices the unified queue into the ticket.
- **Engine mutation:** `state.scheduled`, `state.competitors.elevatorSlots[].farmBookedUnits`, `state.workOrders`, ledger freight/handling/sale, `state.elevator.settlements`.
- **Scheduler/Night caller:** `createCompetitorSystem` advances NPC arena daily; `applyHaulWorkOrder` completes the haul at work-order settlement and posts handling once.
- **Persisted state & invariants:** delivery ids `DELIVERY-<n>` with `nextDeliveryId` avoiding collisions; receipt id `L-<order>-ELEV` guarded by `hasHaulReceipt`; settlement ticket id guarded by `assertStateInvariants`.
- **Observation/alert:** matrix and observation elevator slice; `observe-alerts` warns on full slots and pending hauls with enabling tools.
- **Ledger/NAV settlement:** freight (`haul_load`), handling (haul completion), queue idle and sale (`settle_elevator`) all post to `marketing`/`cash`/`storage` and feed `scoreFarmRun`.
- **Exact source symbols:** `ELEVATOR_DAILY_BU_CAP`, `receivingCapacityBu`, `remainingReceivingBu`, `unifiedReceivingQueue`, `unifiedElevatorQueueBu`, `elevatorQueueThroughput`, `scheduleHaulBooking`, `withFarmSlotReservation`, `applyHaulWorkOrder`.

## Verdict

Haul booking is a genuine capacity-bounded queue contested by NPC farms; slot allocation reaches the ledger through the settlement ticket and activation/deadlines are observable. The only defect is the coarse/disagreeing slot accounting (ELEV-L2). Fix and regressions: [findings-and-fixes.md#elev-l2--low](findings-and-fixes.md#elev-l2--low).
