# Stage 2 — What the hire actually does versus what it only records

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The hire is correctly an enabling-tool case, not a drilling action: a drill hire never creates a
stand, and immediate drill use is rejected with `ENABLING_TOOL_REQUIRED` pointing at `plant_field`.
But the reverse link is missing. `plant_field` does not need the booking, and the booking does not
provide the machine/operator capacity `plant_field` needs. On the audit persona (no drill owned) the
booking cannot be converted into a drilled stand.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| Hire alone does not create a stand | `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` returns `state` for `plant`/`drill` (the bound `plant_field` order is the only stand path) | source-verified | Pass |
| Immediate drill use is rejected | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (immediate branch: `immediateEnabling = {plant: 'plant_field', drill: 'plant_field'}`) | source-verified | Pass |
| Rejection names exactly `plant_field` | result `data.enablingTool` and `ENABLING_TOOL_REQUIRED` notice via `withContractorRefusalNotice`; code is registered in `src/farmbench/tools/tool-codes.ts` | source-verified | Pass |
| Booking is required for drilling | **not enforced**: `src/farmbench/tools/registry-work-order-planting.ts#contractorBookingForPlanting` returns `{ok: true, bookingId: ''}` when no booking id is supplied | source-verified | Fail (by design, but contradicts "enabling") |
| Booking must match field, service (`drill`/`plant`) and window | `#contractorBookingForPlanting` checks `supplierId`, service, `dueDay..endDay`, and `BOOKING_ALREADY_USED` | source-verified | Pass (legacy path) |
| `plant_field` inside the window consumes seed and establishes a drilled stand | seed gate `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` + consumption `#consumeSeedInventoryForPlantOrder`; stand applied by the zoned/whole-field plant completion | source-verified | Pass **only when an owned plant-capable machine and operator bind** |
| Hired crew-days stand in for an unavailable owned drill/operator | no contractor read in `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, or `src/farmbench/engine/scheduler/machine-capability.ts`; `plant_field` calls `maybeActivateCropWorkOrder({requireRunnable: true})` | source-verified | **Fail** — see CD-02 |
| A paid hire can never become drilling | on the no-drill farm the booking reaches `deferAwaitingEnablement` three times and then `settleBookingForfeiture` (25%, −3 standing), never a stand | source-verified | **Fail for the persona** — see CD-02, CD-12 |

## Full trace

1. **Immediate hire.** `hire_contractor {service:'drill'}` with no `startDay`/`bookOnly`:
   `hireContractorToolEntry.invoke` returns `ENABLING_TOOL_REQUIRED` with
   `data.enablingTool = 'plant_field'` and appends a `NOTICE-CONTRACTOR-REFUSAL-…` notice. No field is
   read, no capacity is drawn, no cash moves.
2. **Future booking.** `hire_contractor {service:'drill', fieldId, startDay}`: the handler validates
   the field and acres, quotes the week through `bookContractor`, and appends a
   `contractor_booking` item to `state.scheduled`. No work order, no stand, no cash.
3. **Enabling plant.** `plant_field` with `bookingId`/`contractorBookingId`: the booking gate
   validates id/field/service/window/reuse, then a normal plant order is created. The order is
   activated only against an owned machine with the `plant` capability and a real operator
   (`bindRunnableCropWorkOrder` → `activateOperationWorkOrder` → `machineCapabilityVerdict`). Seed is
   consumed only once the order binds. The booking id is copied into `effectData.bookingId`.
4. **Night settlement.** `settleDueContractorBookings` looks for a completed `plant_crop` order with
   the same booking id and field (`boundPlantApplication`). Found → charge `amountCents`
   (rate × acres) to `contractor_expense`/cash, +2 standing, remove the booking. Not found →
   `deferAwaitingEnablement` (due day +1, deferral counter +1); the third deferral forfeits 25% and
   applies −3 standing.
5. **Persisted state.** The stand lives on `field.cropStand`/zone stands; the booking on
   `state.scheduled`; the deferral counter in `programsState.funds['contractor_booking_deferrals:<id>']`.
6. **Observation.** Bookings expose `enablingApplied` by searching completed plant orders with the
   booking id; the alert for plant/drill bookings names `plant_field`.
7. **Ledger/NAV.** No posting at booking. At Night, either the full locked cost or the 25% forfeiture
   posts (or an accounts-payable liability when cash is short).

## Findings

- CD-02 (High): booked crew-days do not substitute for a machine/operator or scheduler capacity.
- CD-11 (Medium): the booking does not pre-check plantability.
- CD-12 (Medium): a pending/cancelled plant order blocks re-use and the booking then forfeits.
- CD-13 (Medium): zoned plant accepts `bookingId` in the gate but stamps only `contractorBookingId`.
