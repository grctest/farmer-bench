# Stage 2 — What it does vs what it only records

## Verdict

**Partially functional** (source-verified). The hire records cost/capacity only
and correctly redirects to `plant_field`; the enabling path is present and
seed/soil gated, but it still depends on an owned plant-capable machine (F-01).

## Scope

Verify that hiring alone creates no stand, that immediate drill use is rejected
and redirected to `plant_field`, that the observation names that exact tool,
that `plant_field` inside the booking window consumes seed and establishes the
stand, and that a paid hire cannot book cost forever without a path to enable.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Immediate-use rejection | `hire-contractor.ts` lines 294–310 | `drill` (and `plant`) with no `bookOnly`/`startDay` returns `ENABLING_TOOL_REQUIRED`, `data.enablingTool: 'plant_field'`, and appends a notice via `withContractorRefusalNotice` naming `plant_field` | source-verified |
| Booking persist | `hire-contractor.ts` lines 746–780 | Creates a `contractor_booking` scheduled item with `productId:'drill'`, `supplierId: fieldId`, `amountCents`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec`; no cash moves at booking | source-verified |
| Enabling tool | `field-work.ts` `plant_field` (order 11, phase `*`) → `registry-work-order-planting.ts#createPlantingWorkOrder` (line 668) | Validates booking via `contractorBookingForPlanting` (line 256): same field, `productId` in `drill`/`plant`, open window, written crop/seed terms, no prior `plant_crop` with the same `bookingId` | source-verified |
| Work order binding | `plant_field` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder(..., {requireRunnable:true})` → `registry-work-order-zones.ts#bindRunnableCropWorkOrder` (line 274) | Requires a free owned machine; no machine ⇒ `NO_CAPABLE_EQUIPMENT` (line 518). The booking id is **not** used to supply the machine (F-01) | source-verified |
| Stand creation | `registry-work-order-planting.ts#createPlantingWorkOrder` + `crop-completion.ts` `applyCropWorkOrderCompletion` | `plant_crop` order carries `bookingId`; when it completes, the stand is created with `seedQuality`, `populationFactor`, `standFraction`; seed consumed via `consumeSeedInventoryForPlantOrder` | source-verified |
| Night settlement | `labor-system.ts#runNightDomainPasses` (line 582) → `coop-system.ts#settleDueContractorBookings` (line 1208) | Only charges when `boundPlantApplication` (line 1032) finds a complete `plant_crop` order with the same field + `bookingId`; otherwise defers via `deferAwaitingEnablement` (line 1164) up to 3 times, then forfeits 25% | source-verified |
| Paid-but-unenabled path | `coop-system.ts#deferAwaitingEnablement` (line 1164) | Notice `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT` names `plant_field`; after 3 deferrals, `settleBookingForfeiture` retires the item with 25% and −3 | source-verified |
| Observation names tool | `observe-views.ts` lines 8100–8190 | `enablingTool: 'plant_field'` and `nextEnablingTool: 'plant_field'` on drill bookings; `enablingApplied` flag | source-verified |
| Alert names tool | `observe-alerts.ts` `plantAlerts` (line ~3291) | Alert says "use plant_field with the booking id before settlement, or cancel_contractor_booking to forfeit …" | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Hire alone creates no stand | source-verified | `hire-contractor.ts` booking branch (no field mutation) |
| Immediate drill rejected and redirected to `plant_field` | source-verified | `hire-contractor.ts` lines 294–310 |
| Observation/notice names `plant_field` | source-verified | `observe-views.ts`, `observe-alerts.ts`, `withContractorRefusalNotice` |
| `plant_field` consumes the persisted booking | source-verified | `contractorBookingForPlanting`, `effectData.bookingId` |
| Night charges only when the bound plant completed | source-verified | `settleDueContractorBookings` + `boundPlantApplication` |
| Enabling works without owned machine | **fails** | `bindRunnableCropWorkOrder` → F-01 |
| `drill` has distinct agronomy from `plant` | **no** | same `plant_field`/row planter → F-13 |

## Findings

- **F-01 (High):** a booked drill cannot be enabled by a farm without an owned
  plant-capable machine; the crew-days do not substitute for the binding.
- **F-13 (Low):** no drill-specific agronomic effect.

## Notes

- A paid hire is not a permanent sink: the 3-deferral path forfeits it at 25%
  with −3 standing instead of charging it forever.

