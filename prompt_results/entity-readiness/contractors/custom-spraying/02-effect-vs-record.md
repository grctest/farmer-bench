# Stage 2 — What it does versus what it only records

Status: **partially functional**. The defining enabling-tool contract holds for booking: a paid hire records capacity and locked cost and changes no crop or pest state, and productless immediate spraying returns `ENABLING_TOOL_REQUIRED` naming `spray_field`. However, the booked window cannot be fulfilled by a farm without an owned spray-capable machine/operator (F0), a second under-gated immediate application path exists (F1), and the enabling `bookingId` is not validated at creation (F4).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Booking records only | The future-booking branch appends a `contractor_booking` row to `state.scheduled`; it does not touch fields, crop/pest state, soil or cash | source-verified |
| Immediate productless rejection | `hire_contractor service:spraying` without a `productId` or a positive `rateLPerAcre` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'` and a reason naming `productId`/`rateLPerAcre` | source-verified |
| Immediate plant/drill rejection | Immediate `plant`/`drill` returns `ENABLING_TOOL_REQUIRED` naming `plant_field` before any field resolution | source-verified |
| Booked window → enabling application | At Night, `settleDueContractorBookings` checks `boundSprayApplication(next, item)`: a completed `workOrders` entry with `status === 'complete'`, same `fieldId`, `effectData.kind === 'spray_field'`, `effectData.bookingId === item.id`; otherwise it calls `settleBookingForfeiture` (25% + −3) | source-verified |
| Nominal application effect | `applySprayWorkOrder` → `applySprayWorkOrderCore` mutates `field.sprayApplications`, `sprayRateByProduct`, `sprayRateYearIndex`, `rei`, `plantBack*`, `herbicideCarryover`, `weedSeedbank`, `sprayDamage`; `sprayEfficacyForField`/`sprayControlRecently` then feed the pest/disease model | source-verified |
| Residue / quality | `applySprayWorkOrder` records residue for a bound machine and applies label violations via `applySprayLabelChecks`; crop quality derives from mutated field state | source-verified |
| Double-application guard | `contractorBookingFieldEffect` returns `state` unchanged for `spraying`; Night settles the locked fee only because the bound `spray_field` already applied the effect | source-verified |
| No-rig fulfilment (F0) | `spray_field` → `createSprayWorkOrder` → `maybeActivateCropWorkOrder(..., { requireRunnable: true })` → `bindRunnableCropWorkOrder`, which scans only `state.machinery.machines` + owned/employed operators. A contractor booking id is never consulted; with no spray-capable owned machine the call returns `NO_CAPABLE_EQUIPMENT` and the booking later forfeits | source-verified |
| Effect source is state/catalog-derived | `sprayEffectData` in the immediate path is built from caller `productId`/`rateLPerAcre`, then validated against catalog/inventory; in the booked path the effect comes from the `spray_field` order, not the booking | source-verified |
| Forged booking id | `spray_field` copies any caller `bookingId` into `effectData.bookingId` with no check that a live spraying booking exists for that field (F4) | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | Booking: `hire_contractor` with `{service:'spraying', fieldId, bookOnly:true, startDay, endDay?, acres?, rateCentsPerAcre?}`; immediate productless: `{service:'spraying', fieldId}`; enabling: `spray_field` (`phase: 'M/A/E'`, args `field_id`, `product_id`, `rate_l_ac`, optional `booking_id`, `operator_id`, setup/ticket). |
| Registration / availability predicate | `hire_contractor` requires `externalLaborAllowed(state)`; `spray_field` is an unrestricted M/A/E field-work tool. |
| Handler | `hireContractorToolEntry` booking branch (~lines 380–809) and immediate branch (~810–1557); `spray_field` entry in `tools/registry/field-work.ts` → `createSprayWorkOrder`. |
| Engine mutation | Booking: `state.scheduled` append (`contractor_booking`, `effectKind: 'field_effect'`). Application: `createSprayWorkOrder` → scheduler completion → `applySprayWorkOrder`. Night: `settleDueContractorBookings` → `boundSprayApplication` check → `contractorBookingFieldEffect` (no-op for spraying) → ledger + standing. |
| Scheduler / Night caller | `createLaborSystem` → `runNightDomainPasses` → `settleDueContractorBookings`; bound check in `src/farmbench/engine/coop-system.ts#boundSprayApplication`. |
| Persisted state & invariants | Booking row validated by `assertScheduledItems`; row is removed on settlement/forfeiture; the `spray_field` effect carries `bookingId` (no invariant validates its relation to a scheduled row). |
| Observation / alert | `contractor.bookings[].enablingApplied` is true only when a completed `spray_field`/`plant_crop` order on that field carries the matching `bookingId`. There is no spraying booking alert or `nextEnablingTool` (F3). |
| Ledger / NAV settlement | Booking: no cash; the locked booking is a liability until settlement. `spray_field` completion: chemical cost posts `crop_protection`/`inventory`. Night: `contractor_expense`/`cash` once. |
| Exact source symbols | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`; `tools/registry/field-work.ts` (`spray_field`); `tools/registry-work-orders.ts#createSprayWorkOrder`, `#createOperationWorkOrder`; `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `tools/registry-work-orders.ts#activateCropWorkOrderCore`; `engine/coop-system.ts#boundSprayApplication`, `#contractorBookingFieldEffect`, `#settleDueContractorBookings`; `engine/crop-operations.ts#applySprayWorkOrder`; `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`. |
| Evidence class | source-verified |

## Key observation

The "hire secures capacity; a later `spray_field` actually sprays" model is implemented in the handler and settlement code, and the hire alone never mutates crop state. But the **second half is unreachable for the prompt's no-rig persona**: the enabling `spray_field` order requires an owned sprayer/operator, and nothing in `createSprayWorkOrder`, `activateCropWorkOrderCore` or `bindRunnableCropWorkOrder` reads a live `contractor_booking` (F0). The only working application path for a no-rig farm is the immediate `hire_contractor` branch with a product and rate (F1), which bypasses several gates that `spray_field` applies (F1).

The immediate breadcrumb (`ENABLING_TOOL_REQUIRED`) is correct for productless spraying, but it is returned as tool data without a durable notice; see F3.
