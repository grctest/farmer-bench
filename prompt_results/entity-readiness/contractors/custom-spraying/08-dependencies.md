# Stage 8 — Interaction with fields, herds, machines and staff

Status: **partially functional**. Field/phase scoping, apiary/neighbour gating, service separation and no-herd mutation are in place. The hired crew-days do **not** substitute for an owned sprayer/operator in the booked path, which breaks the prompt's central no-rig persona (F0).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Real field and phase | `hire_contractor` resolves `fieldId` from `state.fields`; rejects unknown/energy fields; phase gate M/A/E | source-verified |
| Only that field changes | `applySprayWorkOrderCore` maps `state.fields` and replaces only `fields[fieldIndex]`; no herd or other-field mutation | source-verified |
| Hired crew substitutes for owned kit (F0) | Booking appends crew-days + a `contractor_booking`; no work-order binding. `spray_field` requires an owned spray-capable machine + operator (`bindRunnableCropWorkOrder`), so a no-rig farm gets `NO_CAPABLE_EQUIPMENT`/stays `QUEUED` rather than binding the booked crew | source-verified |
| Immediate contractor path | `hire_contractor` immediate spraying creates a synthetic order with `machineId: 'CONTRACTOR'` and `operatorId: 'CONTRACTOR'` (or an existing certified worker) and calls `applySprayWorkOrder` directly; this is the only path a no-rig farm can use and it skips the booking/enabling contract | source-verified |
| Downwind apiary / sensitive neighbour | `applySprayLabelChecks` resolves nearest sensitive neighbour and bloom/foraging hives (`POLLINATOR`); `sprayDriftDecision` is the blocking drift gate on `spray_field`; `applySprayDriftComplaints` charges downwind neighbours after application | source-verified |
| Gate timing | Apiary/pollinator and drift gates are on the **enabling application** (`spray_field`), not on the booking; as prompted | source-verified |
| Service separation | `CONTRACTOR_SERVICE_FOR_OPERATION` maps `harvest→combine_harvest`, `spray→spraying`, `till→till`, `plant→plant`; `spraying` has its own 40-crew-day pool and 900¢ base | source-verified |
| No double counting of labour | Immediate path persists a `hire_contractor_crew` marker so the pool shrinks and does not charge owner hours; booked path never binds a crew, and the enabling `spray_field` requires its own owned operator | source-verified |
| Herds | No herd state is read or changed by the spraying service except apiary/bee gates | source-verified |
| Machines | No owned machine wears or fuels in the immediate contractor path (`machineId: null` on the legacy contractor record and synthetic `CONTRACTOR`); booked `spray_field` would require an owned machine | source-verified |
| Residue / contamination | `applySprayWorkOrder` calls `recordSprayResidue` with the synthetic `CONTRACTOR` id when the immediate path runs; the booked path records on the owned sprayer | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `hire_contractor` (`fieldId`, `service`, `startDay`, ..., `productId`, `rateLPerAcre`), `spray_field` (`fieldId`, `productId`, `rateLPerAcre`, `bookingId`, `operatorId`, `machineId`). |
| Registration / availability predicate | `hire_contractor` requires external labour; `spray_field` is M/A/E and unrestricted. |
| Handler | `hireContractorToolEntry` (booking/immediate); `createSprayWorkOrder` → `activateCropWorkOrderCore`/`bindRunnableCropWorkOrder` for the enabling order. |
| Engine mutation | Field-local spray state; crew-day marker for immediate hires; `state.scheduled` for bookings; no herd mutation. |
| Scheduler / Night caller | `createSchedulerSystem` runs `spray_field` orders only when bound to owned machine/operator; Night `settleDueContractorBookings` requires the completed bound order. |
| Persisted state & invariants | `fields[i]`, `workOrders`, `scheduled`, `programsState.funds` marker (`hire_contractor_crew`); `assertScheduledItems`; completion `effectData.bookingId`. |
| Observation / alert | Field state, work-order queue, `CAPACITY_SHORTFALL` notice (names `hire_contractor` as fallback even when the agent already holds a spraying booking); no spraying booking alert (F3). |
| Ledger / NAV settlement | Immediate: contractor fee + chemical cost; booked: chemical cost at application + contractor fee at Night. |
| Exact source symbols | `tools/registry/machinery/hire-contractor.ts#contractorContext`; `tools/registry-work-orders.ts#createSprayWorkOrder`, `#activateCropWorkOrderCore`; `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkStandardSprayBlocks`; `engine/community.ts#nearestSensitiveNeighbour`, `#driftComplaintRisk`; `engine/coop-system.ts#boundSprayApplication`; `engine/scheduler/index.ts#operatorQualifiedForOperation`, `#runScheduler`; `engine/crop-operations.ts#applySprayWorkOrder`. |
| Evidence class | source-verified |

## F0 detail (Critical)

The prompt's defining scenario — a farmer without a qualified rig hires `spraying`, books a window, then runs `spray_field` to actually spray — fails at the enabling step:

1. `hire_contractor` appends a `contractor_booking` and nothing else; no machine, operator or work-order capability is unlocked.
2. `spray_field` → `createSprayWorkOrder` → `maybeActivateCropWorkOrder(..., { requireRunnable: true })` → `bindRunnableCropWorkOrder`, which searches only `state.machinery.machines` and owned/employed operators. With no spray-capable owned machine it returns `NO_CAPABLE_EQUIPMENT` (or, if a non-spray machine exists, fails the capability gate) and the order cannot complete.
3. The scheduler never reads `contractor_booking` when dispatching; its shortage notice tells the agent to call `hire_contractor` again. The booking is not recognised as covering the order.
4. When the booked day arrives, `settleDueContractorBookings` sees no `boundSprayApplication` and forfeits: 25% of the locked cost and −3 standing (see also F10: no awaiting-enablement deferral).

The only path a no-rig farm can actually use today is immediate `hire_contractor` with `productId` + `rateLPerAcre`, which bypasses the enabling contract and the F1 gates. This contradicts the "custom hire is booking plus an enabling path" model.

**Fix:** in `bindRunnableCropWorkOrder` / `activateCropWorkOrderCore` (or early in `createSprayWorkOrder`), resolve `order.effectData.bookingId` against a live `contractor_booking` with `productId === 'spraying'` and `supplierId === order.fieldId`. When it matches, bind synthetic contractor capacity (`machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'`) for the order, consume/verify that booking's crew-days, and make the scheduler treat the order as runnable without owned-machine wear or owned-operator hours. If no booking matches, keep the existing owned-equipment gate.

**Positive regression:** on a farm with no sprayer and no certified worker, book a spraying window, call `spray_field` with the booking id, complete the order, and settle at Night for the locked fee without a forfeiture.
**Negative regression:** a farm with a booking for a different field (or no booking) cannot use contractor capacity; the order remains refused/queued and the booking is not consumed or silently refunded.
