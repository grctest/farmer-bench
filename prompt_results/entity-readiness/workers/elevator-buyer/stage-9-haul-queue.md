# Stage 9 — Specific duties: haul booking queues and contested slots

Scope: real queue with fair ordering and capacity ceiling; NPC competition for the same slots; allocation reaching the ledger; actionable activation; observable position/deadlines.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `schedule_delivery` (logistics, `M/A/E`, admits `deliveryDay`/`bushels`/`dest`/`qty`), `haul_load` (`M/A/E`, admits `fieldId`/`lotId`/`bushels`/`dest`), `get_elevator_slots` (`*`), `activate_work_order` (scheduler). |
| Registration / availability | `logistics.ts:617-852,853-932`; `foundation.ts:155-161`; `scheduler` entries; no duplicate names. |
| Handler | `scheduleHaulBooking` (`:418-489`) checks `bookedDeliveryBu + bushels ≤ ELEVATOR_DAILY_BU_CAP`, returns `SLOT_FULL` with capacity details, appends a delivery item and creates a haul work order; `schedule_delivery` returns `nextAvailableDay` (`:889-913`). `haul_load` consumes matching bookings FIFO-like by `state.scheduled` order (`:721-741`) and requires `booked ≥ bushels` (`:683-701`). |
| Engine mutation | `elevatorQueueThroughput` (`elevator.ts:431-468`) processes the queue before the offered load within 5,000 bu/day; `queueIdleCostCents` prices wait; `unifiedElevatorQueueBu` (`elevator.ts:1046-1055`) blends farm + NPC. |
| Scheduler / Night caller | `competitor-arena.ts#elevatorSlots` (`:88-112`) books 40% of each slot to the first NPC; `createCompetitorSystem` regenerates the seven-day window each tick (`:179`). |
| Persisted state + invariants | `state.scheduled` delivery items (validated `invariants.ts:831-832,942-943`), `state.competitors.elevatorSlots` (`invariants-advanced-systems.ts:613-626`), `state.workOrders`. |
| Observation / alert | `observe-views.ts:895-916` `elevator` slice with `slots`/`capacityUnits`/`bookedUnits`/`queueDays`; `observe-alerts.ts:1350-1360` full-slot alert; haul result carries `workOrderId`, `enablingTool:'activate_work_order'`, `activationCode`, `queueWaitHours`, `acceptedBu`, `deferredBu` (`logistics.ts:828-847`). |
| Ledger / NAV settlement | Freight posts `marketing`/`cash` on successful haul (`logistics.ts:788-804`); queue idle posts at settlement (`:1344-1363`); `buildSettlementTicket` receives `queueCostCents` (`:1376`). NAV reads cash. |
| Exact source symbols | `logistics.ts#ELEVATOR_DAILY_BU_CAP` (86), `#bookedDeliveryBu` (357), `#scheduleHaulBooking` (418), `#nextDeliveryId` (404), `#competitorQueueBuForDay` (139), `#unifiedReceivingQueue` (376); `elevator.ts#elevatorQueueThroughput` (431), `#unifiedElevatorQueueBu` (1046); `competitor-arena.ts#elevatorSlots` (88). |
| Evidence class | source-verified; no runtime probe. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization → `invokeTool` → `schedule_delivery`/`haul_load` reserve capacity in `state.scheduled` and bind or queue a haul work order → `runScheduler` advances the order → `applyHaulWorkOrder` moves grain and increments `elevator.tickets` → Night `competitors` system sets NPC occupancy → `settle_elevator` prices queue idle through `unifiedReceivingQueue`/`buildSettlementTicket` → observation publishes slots and activation alerts → freight/idle post to ledger → NAV reads cash → invariants validate scheduled items and slots.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Booking, haul and slot-read tools registered. |
| Reachable | Pass | `SLOT_FULL` gives the next available day; work orders expose activation args. |
| Executed | Pass | Bookings and work orders are real persisted state. |
| Effective | **Partial** | The farm queue and NPC occupancy are separate stores: `scheduleHaulBooking` never decrements `elevatorSlots.bookedUnits`, and NPC 40% is not subtracted from the farm's 5,000 bu booking allowance (`EB-05`). Slots regenerate each tick, so fair ordering is only FIFO over `state.scheduled`, not a shared contested queue. |
| Observable + recoverable | **Partial** | `get_elevator_slots` shows NPC booking only, not farm bookings; queue position is in the haul result but not in the observation slice (`EB-05`). |
| Settled + durable | **Partial** | Farm bookings persist; slot-level state is rebuilt nightly (`EB-05`). |
| Repeatable + economical | Pass (source) | `SLOT_FULL`/`DELIVERY_DEFERRED`/`PENDING_RESOURCES` fail safely; no runtime re-probe. |

Stage verdict: **Partially functional** — find `EB-05` (Medium).
