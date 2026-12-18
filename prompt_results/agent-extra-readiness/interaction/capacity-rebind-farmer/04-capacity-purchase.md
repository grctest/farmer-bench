# Stage 4 — Capacity purchase

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

Question: does buying a machine or hiring crew persist a state mutation that the
capacity computation then reads?

## What works

- **`buy_machine` mutates the exact array capacity filters.**
  `src/farmbench/tools/registry/machinery.ts#buyMachineToolEntry` posts a balanced
  ledger entry (`equipment` debit, `cash` credit, `machinery.ts:1250-1267`) and
  calls `equipment-acquisition.ts#buyMachine` (`machinery.ts:1268-1270`), appending
  a `MachineState` to `state.machinery.machines` — the array
  `capacityResourcesForState` filters at `capacity.ts:372-379`. The result
  publishes `delivered`, `leadTimeDays` and `queuePosition` (`machinery.ts:1281-1290`).
- **`hire_worker` mutates the exact array capacity counts.**
  `src/farmbench/tools/registry/labor.ts#laborToolEntries` builds an employed
  `WorkerState` (`employed: true`, `labor.ts:622-636`) and calls
  `hireWorker(existing, worker)` into `state.labour.workers`
  (`labor.ts:642-645`), which is what `capacity.ts:348-351` counts.
  `manage_workforce` reuses the same priced hire handler
  (`src/farmbench/tools/registry/workforce.ts:58-64`).
- **Settlement is real, not a notice.** Capital is posted to the ledger
  (`machinery.ts:1250-1267`) and payroll/wages flow through the labour seam
  (`lat.md/machinery-labor.md#Hiring, morale, and comp`).
- **Delivery is genuine state.** `buy_machine` stamps `availableDay`/
  `availableYearIndex` (`machinery.ts:1230-1236`) and
  `machinery.ts#machineDelivered` (`:710-718`) gates the slot. A machine bought
  with lead time rebinding on its delivery day is the documented contract
  (`lat.md/scheduler.md#Capacity`: "delivered, serviceable fleet"), not a bug.

## What is broken or missing

- **A purchase that adds no slot is not explained (finding M2).** A machine that is
  undelivered, grounded (`condition < GROUNDED_CONDITION`, `machinery.ts:722-724`),
  laid up for the year (`machinery.ts:733-738`) or out of service sits in the fleet
  but contributes zero. The agent sees the fleet list grow and capacity stay flat
  with no `pending/undelivered/excluded` row on the capacity readout
  (`observe-views.ts:5323-5336`, `scheduler.ts:265-334`).
- **A hired hand adds an integer crew slot immediately while usable hours ramp.**
  `crew = 1 + employed` rises at once (`capacity.ts:389`); the 14-day onboarding
  multiplier only discounts hours through `effectiveCrewHoursFactor`
  (`capacity.ts:352-371`; `lat.md/machinery-labor.md#Hiring, morale, and comp`).
  The capacity readout does not say "slot now, full hours on day 14".
- **Contractor hire does not rebind dispatch slots (finding L5).**
  `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`
  (`:199-208`) books against the separate physical pool
  `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` (`:142`) and
  `#bookContractor` (`:363`), with recorded-only services for haul/bale/truck
  (`lat.md/machinery-labor.md#Contractor capacity`). It never touches
  `capacityResourcesForState.crew`. The agent can only grow dispatch slots through
  `hire_worker`, not through `hire_contractor`; nothing in the tool surface labels
  that distinction.
- **Unavailable hands still count (finding M3).** See stage 2.

## Fix

- Add `pendingDelivery`, `grounded`, `laidUp`, `outOfService` and `unavailable`
  id/reason arrays to `CapacityTruthView` and to `get_action_capacity`, so a
  no-slot purchase is attributable (`capacity.ts:1039-1083`,
  `scheduler.ts:265-334`, `observe-views.ts:5323-5336`).
- Publish `crewHoursRampFactor` and the onboarding end day next to `schedulableCrew`.
- State in the `hire_contractor` description that contractor crew-days are a
  separate pool and do not change dispatch slots
  (`src/farmbench/tools/registry/machinery/hire-contractor.ts:207-208`).
