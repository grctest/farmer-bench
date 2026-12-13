# Stage 2 - What it actually does versus what it only records

Verdict: **Partially functional** (DRL-01: the hire records cost and standing but supplies no machine, operator or crew to the enabling order).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Immediate use is rejected and redirected | `hire_contractor` with `drill` and no `startDay`/`bookOnly` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` and writes an `ENABLING_TOOL_REQUIRED` refusal notice | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:246-276` |
| Hire alone creates no stand | the future-booking branch only appends a `contractor_booking` item to `state.scheduled`; no field/stand mutation | source-verified: `hire-contractor.ts:371-690` |
| Enabling order must name the booking | `plant_field` -> `createPlantingWorkOrder` -> `contractorBookingForPlanting` checks the id is a `contractor_booking` for `drill`/`plant`, that `supplierId` equals the field, that no plant order already used it, that today is inside `dueDay..endDay`, and that crop/seed-lot/seed-unit terms match the written spec | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:196-283,715-721` |
| Booking id is persisted on the plant effect | `effectData.bookingId` is written on the plant work order | source-verified: `registry-work-order-planting.ts:1368-1371` |
| `plant_field` consumes seed and establishes the stand | `requireSeedInventoryForPlantOrder` before the order is created (`:1553`), `consumeSeedInventoryForPlantOrder` only when the order is bound (`:1613-1630`) | source-verified: `registry-work-order-planting.ts:1553,1585-1630`; `src/farmbench/engine/input-market.ts:1418-1468` |
| Night does not mint a second stand | `contractorBookingFieldEffect` returns state unchanged for `plant`/`drill` because the bound order already created the stand | source-verified: `src/farmbench/engine/coop-system.ts:850-858` |
| Night requires the bound completed order | `boundPlantApplication` matches `status === 'complete'`, same field and `effectData.bookingId === item.id`; otherwise the booking defers/forfeits | source-verified: `coop-system.ts:792-806,1168-1189` |
| Enabling order ignores the booking for resources | `plant_field` calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })`; `bindRunnableCropWorkOrder` enumerates only owned machines and employed/owner operators, never `contractor_booking` entries | source-verified: `registry-work-order-planting.ts:1599-1601`; `src/farmbench/tools/registry-work-order-zones.ts:269-302` |
| No owned machine means refusal | when `machineIds.length === 0` the binding returns `NO_CAPABLE_EQUIPMENT`; with machines but no capable implement it queues the order, and the scheduler still requires a bound machine+operator | source-verified: `registry-work-order-zones.ts:490-520`; `src/farmbench/engine/scheduler/index.ts:1355-1382` |
| Paid hire can be lost without drilling | with no machine/operator free, the queued order never completes; the booking defers three nights then forfeits 25% and -3 standing | source-verified: `coop-system.ts:924-960,1168-1189` |

## Notes

- The design is "hire secures capacity, `plant_field` does the work". In source the hire secures nothing the work needs: the plant order is activated with the farm's own machine and operator, and the booking is only a settlement obligation keyed by the order's `bookingId`.
- Consequence for the persona (a farmer without a drill): `plant_field` either refuses (`NO_CAPABLE_EQUIPMENT`) or binds a bare tractor with no planting implement, because `resolveMachineBinding` skips the capability check when no attachment is supplied (`src/farmbench/tools/registry-work-order-activation.ts:1464-1508,949-975`). Either way the contractor crew is not simulated as doing the drilling.
- This is DRL-01 in [findings-and-fixes.md](findings-and-fixes.md). The prior-run hand-off note PL-N1 (booking id validated by `plant_field`) is confirmed resolved and not re-reported.
