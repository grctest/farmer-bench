# Stage 3 — Slot booking, haul dispatch and queue handling

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified`; no runtime probe.

**Stage verdict: Partially functional.** The booking → haul → queue → work-order path is implemented, but the helper booking path returns a rejected status (EM-02), hides the haul activation step (EM-06), and the queue/throughput surfaces disagree (EM-03, EM-04).

## Public tools in the loop

| Tool | Domain / phase | Provider schema keys | Handler |
|---|---|---|---|
| `schedule_delivery` | `logistics`, `M/A/E`, order 53 | generated: `action, bushels, qty, deliveryDay, dest, destination, ...` | `logistics.ts` `schedule_delivery` → `deliverySlotsForDest`, `bookedDeliveryBu`, `competitorQueueBuForDay`, `receivingCapacityBu`, `withFarmSlotReservation`, `nextDeliveryId` |
| `haul_load` | `logistics`, `M/A/E`, order 18 | generated: `action, lot_id, field_id, bushels, qty, quantity, dest, destination, machine_id, operator_id, enforceDelivery, ...` | `logistics.ts` `haul_load` → `rankHaulDestinations`, `bookedDeliveryBu`, `unifiedReceivingQueue`, `elevatorQueueCost`, `haulLoadGate`, `createOperationWorkOrder`, `activateOperationWorkOrder`, `postLedgerEntry` |
| `sell_spot` (`scheduleHaul: true`) | `markets`, `E`, order 22 | generated; includes `schedule_haul`, `truckId`, `lot_id`, `quantity` | `markets-tool-sell-spot.ts` `sellSpotToolEntries` → `rankHaulDestinations`, `scheduleHaulBooking` |
| `activate_work_order` | `scheduler`, `M/A/E` | generated | `scheduler.ts` → `activateOperationWorkOrder` |
| `get_elevator_slots` | `competitors`, `*` | paged read | `foundation.ts` reads `state.competitors.elevatorSlots` |

## Trace: explicit booking path (`schedule_delivery` → `haul_load` → `settle_elevator`)

| Link | Symbol | Evidence class |
|---|---|---|
| Availability | `schedule_delivery`/`haul_load` phase `M/A/E`; `availableToolsForState` admits all phases matching `isToolAvailableInPhase` | source-verified |
| Hours gate | `schedule_delivery` uses `deliverySlotsForDest(catalog, dest)` (spot_elevator: morning + afternoon) and `deliveryWithinHours`; evening call → `OUT_OF_HOURS` with `enablingTool: schedule_delivery` | source-verified |
| Capacity gate | `bookedDeliveryBu(dest, dueDay, dueYearIndex) + competitorQueueBuForDay(state, dueDay, dest) + bushels > receivingCapacityBu` → `SLOT_FULL` with `farmBookedBu`, `npcBookedBu`, `capacityBu` and `nextAvailableDay` (searched 8 days) | source-verified |
| Booking persistence | `state.scheduled` row `{id: DELIVERY-n (monotonic), kind: 'delivery', productId: canonicalDeliveryDest(dest), quantity, unit: 'bu', dueDay, dueYearIndex}`; `nextDeliveryId` scans the high-water sequence so consumed ids never recycle; `withFarmSlotReservation` mirrors farm units onto the matching `SLOT-<year>-<day>` keeper | source-verified |
| Haul requires same-day booking | `haul_load` finds `bookedDeliveryBu(..., state.clock.day, yearIndex)`; insufficient → `SLOT_REQUIRED` with `dest`, `bushels`, `booked`, reason — returns **before** any work order or ledger write | source-verified |
| Reservation & crop-share gate | `haul_load` refuses `cropShareReservedQuantity > 0` (`PRECONDITION_FAILED`, `enablingTool: settle_crop_share`) and `bushels > lot.quantity - haulReservedQuantity` (`PRECONDITION_FAILED`, `enablingTool: activate_work_order`, `alternativeTool: cancel_work_order`) | source-verified |
| Freight | `freightCostCents(haulDistanceKm(dest), truckLoadsForBushels(bushels))`; `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` before work order; on success debit `marketing` / credit `cash` (once) | source-verified |
| Work order | `createOperationWorkOrder(state, 'haul', {fieldId}, {kind:'haul_grain', lotId, bushels, dest})` → status `proposed`; `haul_load` then calls `activateOperationWorkOrder` with chosen/requested `machineId` + `operatorId` (defaults `W-owner`) and returns `workOrderId`, `enablingTool: 'activate_work_order'`, `activationArgs`, `activationCode` | source-verified |
| Freight rollback | A rejected activation returns before the ledger post with the booking unconsumed; the prior work order stays `proposed` (reserves bushels via `haulReservedQuantity`) and the result names an enabling tool (`activate_work_order` / `train_worker` / `manage_workforce`) | source-verified |
| Booking consumption | On success the same-day booking rows for `canonicalDest` are decremented (partial bookings keep the remainder; zero rows are removed) after the work order is created | source-verified |
| Execution | Scheduler `createSchedulerSystem` advances active work orders; completion calls `applyCropWorkOrderCompletion` → `applyHaulWorkOrder` (`crop-haul.ts`), which posts the handling fee (`ELEVATOR_HANDLING_CENTS_PER_BU × bushels` to `storage`/`cash`), moves `hauledBushels` from the farm lot into a new elevator lot `L-<orderId>-ELEV` with `storageStructureId: 'elevator'`, carries quality/moisture/grade/provenance, and removes any matching delivery row. Idempotent via `hasHaulReceipt(order.id)`. | source-verified |
| Queue & deferral | `haul_load` calls `unifiedReceivingQueue(state, dest, bushels, bushels)` and reports `queuedBu`, `queueWaitHours`, `queueIdleCents`, `acceptedBu`, `deferredBu`; it does **not** refuse a deferred load. `settle_elevator` re-computes the queue and refuses with `DELIVERY_DEFERRED` when `deferredOfferedBu > 0`. | source-verified |
| Observation | `buildObservation.salesSlices.elevator` (capacity/booked/farmBooked/available/queue hours, delivery slots, handling and freight constants); `get_elevator_slots`; scheduled delivery appears on the deadline wall (`scheduledDeadline`) but without an enabling tool (EM-10) | source-verified |

## Trace: helper-driven path (`sell_spot` with `scheduleHaul: true`)

- Eligibility: in `sell_spot`, when delivery enforcement is active and the picked lot is not already at `elevator`/`deliveryDest`, a call without `scheduleHaul`/`truckId` returns `DELIVERY_REQUIRED` with `enablingTool: haul_load` and `destination: rankedDestinations[0].buyerId`. With `scheduleHaul` (or `truckId`), the handler calls `scheduleHaulBooking(state, {...input, deliveryDay: clock.day}, lotId, quantity, deliveryDest, context, true)`.
- `scheduleHaulBooking` runs the reservation/crop-share/capacity/hours checks (hours bypassed with `allowOutOfHours = true`), appends the booking, builds the `haul` work order, and activates it only when a `truckId`/`machineId` is supplied. It returns code `DELIVERY_SCHEDULED`.
- **Defect EM-02 (High):** `sellSpotToolEntries` returns that `DELIVERY_SCHEDULED` result directly. `toolStatusForCode` (`registry-types.ts`) only treats `OK`, `QUEUED`, `PARTIAL_FILL` and a short informational set as success; `DELIVERY_SCHEDULED` is a known code but neither accepted nor informational, so the dispatcher envelope labels it `rejected`, increments `session.failureCounts`, and after three identical failures locks the call. In reality a booking row and a work order were committed.
- **Defect EM-06 (Medium):** when no `truckId` is passed, the helper leaves a `proposed` haul order and returns no `enablingTool`/`activationArgs`. `sell_spot` is `E`-only and `activate_work_order` is `M/A/E`-only, so the booking made for the current day cannot be activated until the next day, at which point `applyDeliveryWindowMisses` charges the 8 c/bu penalty and docks standing (unless a truck was supplied and the night tick completes the haul).

## Gate checklist for this stage

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Both tools registered once; schemas admit the handler arguments used (checked via `exportToolSchemas`). |
| Reachable | Pass | `M/A/E`; fuel/cash/truck/operator gates are explicit and name enabling tools. |
| Executed | Partial | Work-order creation, activation, scheduler completion, booking consumption and freight posting are wired, but the `sell_spot` helper branch misreports execution. |
| Effective | Partial | The booking gate and settlement gate disagree on capacity (EM-04); queue term includes non-shared NPC load (EM-03). |
| Observable/recoverable | Partial | `SLOT_FULL` gives `nextAvailableDay`; `SLOT_REQUIRED`, `OUT_OF_HOURS`, `UNKNOWN_FIELD`, `INSUFFICIENT_FUNDS`, `NO_CAPABLE_EQUIPMENT`, `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT` are specific and non-destructive; the helper path's `rejected` status and missing activation hint are the recovery gaps. |
| Repeatable | Pass | Monotonic `DELIVERY-` ids and `allocateWorkOrderId` prevent id reuse; a second load after settlement books and hauls normally in source. |

## Rejection / retry matrix

| Rejection | When | State unchanged? | Next tool disclosed |
|---|---|---|---|
| `OUT_OF_HOURS` | `schedule_delivery` outside catalog slots | Yes | `schedule_delivery` (retry next slot) |
| `SLOT_FULL` | booking would exceed capacity + NPC queue | Yes | `nextAvailableDay` |
| `VALIDATION_ERROR` | non-integer / out-of-range day or non-positive bushels | Yes | — |
| `UNKNOWN_MACHINE` | `schedule_delivery` names a missing truck | Yes | — |
| `SLOT_REQUIRED` | `haul_load` without a covering same-day booking | Yes (checked before work order) | `schedule_delivery` |
| `PRECONDITION_FAILED` | lot reserved for a pending haul / crop-share | Yes | `activate_work_order` / `cancel_work_order` / `settle_crop_share` |
| `INSUFFICIENT_FUNDS` | freight exceeds cash | Yes | `borrow_operating_line` |
| `NO_CAPABLE_EQUIPMENT` / `PAYLOAD_EXCEEDED` | no haul-capable truck or too many bushels | Yes | — |
| `DELIVERY_DEFERRED` | settlement queue offers > 5,000 bu throughput | No (haul already posted) | — (so this fires after money moved) |

No caller-forged economics are reachable in booking: the only caller-controlled numbers are bushels (capped at inventory), delivery day (1..365) and destination (unknown destinations settle at the neutral quote, with no premium). Freight distance comes from a fixed table.

---

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** EM-02 (`DELIVERY_SCHEDULED` is `ok`), EM-06 (helper booking returns activation args and books the next receiving day), EM-03 and EM-04 are implemented and unit-test-verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
