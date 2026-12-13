# Stage 4 - Capacity purchase: does the mutation persist and become visible?

## Design intent

Buying a machine or hiring crew through a tool should persist to state and be
visible to the capacity computation, not just to a display.

## What the code does

- `hire_worker` (`src/farmbench/tools/registry/labor.ts:316-322`) appends an
  employed worker to `state.labour.workers`; headcount is capped by
  `OWNER_SPAN_OF_CONTROL` (`:334-343`). Capacity then reads `1 + employed`
  (`capacity.ts:411`) and the onboarding factor (`:371-377`).
- `buy_machine` (`src/farmbench/tools/registry/machinery.ts:848`) creates a
  `MachineState` with purchase terms, delivery stamps and catalog fuel data
  (`:1177-1252`) through the acquisition path
  (`src/farmbench/engine/equipment-acquisition.ts:53-79`) and records the purchase
  basis. Capacity counts it once delivered, serviceable and not grounded
  (`capacity.ts:391-398`).
- `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts`)
  reserves crew days from the seeded per-service pool
  (`src/farmbench/engine/contractor-capacity.ts#bookContractor`) and applies the
  work immediately through synthetic already-complete orders with
  `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` (`:948-957`,
  `:1017-1023`).

## What works

Both payroll-crew and machine purchases are real, persisted state mutations, and
the capacity functions read exactly those state arrays. The contractor booking
pool is real and bounded, with a seeded weekly draw, reputation scaling and a
cancellation penalty (`lat.md/machinery-labor.md#Contractor capacity`,
`contractor-capacity.ts`).

## What is broken or missing

- **Contractor crew days never become dispatch slots.** `capacityResourcesForState`
  (`capacity.ts:362-425`) never reads `contractorBookings`; contractor work is
  executed as synthetic complete orders, not queued through the shared
  scheduler. The design doc's cross-link "See [[scheduler#Capacity]] for how the
  resulting crew days are consumed" (`lat.md/machinery-labor.md:87`) has no
  matching content in the Capacity section (F1, medium).
- **A new machine does not rebind until its delivery day.** `buy_machine`
  persists `availableYearIndex`/`availableDay` when `leadTimeDays > 0`
  (`machinery.ts:1244-1252`), and `machineDelivered` (`engine/machinery.ts:747-755`)
  excludes it from capacity until then (F2, medium). The purchase result does
  publish the dates, so this is observable, just not obvious from the capacity
  readout.

## How to fix

- For contractors: either state explicitly that contractor work is settled
  outside dispatch slots, or thread booked contractor crew-days into
  `capacityResourcesForState` as a separate `contractorCrewDays` field consumed
  by the scheduler.
- For machines: include undelivered machines with arrival dates in the capacity
  observation so a purchase is visibly pending rather than silently absent.

## Runtime status

Not re-probed.
