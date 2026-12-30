# Contractor work-order completion

Fixed-seed (`1`) probe, zero owned machines. Evidence classes:
`runtime-probed` (numbers), `source-verified` (code path), `doc-verified`
(`lat.md/scheduler.md#Work orders`).

## What the docs promise

Custom-hire work orders should settle into crop state through the same handler
as owned-machine work:
`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, with
the booked booking settled at Night by
`src/farmbench/engine/coop-system.ts#settleDueContractorBookings`
(`lat.md/scheduler.md`; `lat.md/machinery-labor.md#Contractor capacity`).

## Code path

Two entry points reach the same completion handler:

1. Immediate hire — `src/farmbench/tools/registry/machinery/hire-contractor.ts`
   builds a synthetic complete work order (`machineId: 'CONTRACTOR'`) and calls
   `applyCropWorkOrderCompletion` (harvest) or `applySprayWorkOrder` (spray), or
   `applyFieldOperationCompletion` (till). No owned-machine wear or fuel is
   charged (`fuelCents: 0, wearHours: 0, machineId: null`).
2. Booked window at Night — `settleDueContractorBookings` builds the order via
   `contractorBookingWorkOrder` and routes it through
   `contractorBookingFieldEffect` → `applyCropWorkOrderCompletion`, posting the
   locked cost once.

## Probe results

Mature corn stand (150 bu/ac, 40 acres), zero machines, day 150:

### Immediate `hire_contractor` combine_harvest

- `code: OK`, `effect: 'harvested'`
- `costCents: 140000`, `ratePerAcre: 3500`, `machineId: null`,
  `wearHours: 0`, `fuelCents: 0`
- new grain lot: **7,397 bu corn**
- field stand cleared (`cropStand` undefined)
- 1 work order created; 1 ledger posting added
- contractor reputation 50 → 52

### Booked window settlement (`settleDueContractorBookings`, due day 150)

- due booking removed from `scheduled` (`scheduledAfter: 0`)
- stand cleared, **8,000 bu corn** delivered
- cash 10,000,000 → 9,860,000 (locked cost 140,000 debited once)
- last posting memo `Contractor booking CONTRACTOR-combine_harvest-0-F-001-150-1`
- contractor reputation 50 → 52

The booked-window settlement and the immediate hire both complete without any
owned machine in the fleet. This part of the prompt objective passes.

## Boundary observations

- A failed `plant_field` binding still leaves a `proposed` work order stamped
  with the contractor `bookingId`; a retry on the same booking then returns
  `BOOKING_ALREADY_USED` (observed). The booking is not consumed by a paid pass,
  but the id is blocked by the stale proposal.
- `hire_contractor` `plant` immediate is refused by design
  (`ENABLING_TOOL_REQUIRED`); the booked path is the only planting route and
  it dead-ends at the owned-fleet binder (see
  [capacity-reputation-deadend.md](capacity-reputation-deadend.md)).
- The booked settlement does not append a work-order row to
  `state.workOrders` (observed `workOrders: 0` after settlement); it applies
  the crop/inventory effect directly.
