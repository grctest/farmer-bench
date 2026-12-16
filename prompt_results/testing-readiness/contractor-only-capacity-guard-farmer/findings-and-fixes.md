# Findings and fixes - contractor-only capacity-guard farmer

## 1. HIGH (needs runtime confirmation) - Synthetic contractor work orders carry sentinel machine/operator ids the invariant rejects

- Evidence: `src/farmbench/tools/registry/machinery/hire-contractor.ts:1110-1157` appends a completed order with `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'`; `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` (718-719) does the same. `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (853-870) throws for an unknown machine unless the id exists in `state.machinery.machines`, and for an unknown operator unless it is `W-owner` or an employed worker. `src/farmbench/runner/dispatcher.ts` validates every mutation result (1618-1625).
- Impact: if confirmed, immediate contractor field work (harvest/spray/till/tiling) returns `INVARIANT_VIOLATION` and a contractor-only farm is a dead end despite capacity being available.
- Fix: exempt the sentinel in `assertWorkOrders` (e.g. accept `machineId === 'CONTRACTOR'` and `operatorId === 'CONTRACTOR'` as virtual external resources, consistent with `scheduler/index.ts:432` and `labor-system.ts:593`), or stop persisting the synthetic order in `workOrders` and record the job as a settled event/scheduled item. Add a session-level regression test: `invokeTool(session,'hire_contractor',{service:'till',fieldId,...})` expecting `OK` and a following phase tick that keeps invariants passing.
- Positive regression: contractor till on a field succeeds and the next Night tick validates.
- Negative regression: a genuinely unknown machine id on a completed order still throws.

## 2. MEDIUM - Contractor crew-days are not part of scheduler capacity

- Evidence: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives slots only from hands and owned fleet; `contractor-capacity.ts` is never folded into `schedulableCrewSlots`. `hire_contractor` performs the effect in-handler instead.
- Impact: the prompt's premise "contractor slots substitute for owned machines" does not hold; `get_action_capacity` never shows contractor capacity, and a contractor-only agent cannot dispatch through the scheduler at all.
- Fix: either document clearly that contractor work is an immediate handler path (and expose contractor crew-days in `get_action_capacity` as a separate readout), or add a contractor capacity source to `CapacityResources` so custom-hire orders can be scheduled like owned equipment.

## 3. LOW - `cancel_contractor_booking` lives in the broad `machinery` tool group

- Evidence: `src/farmbench/tools/registry/machinery.ts:1994` registers `cancel_contractor_booking` with action `cancel_booking`; the booking itself is created by `hire_contractor` in `machinery/hire-contractor.ts`.
- Impact: discoverability is split across two files/groups; an agent may not connect the penalty (25% of locked cost) to the booking record.
- Fix: return the booking id and the cancellation term from `hire_contractor`'s result (it already discloses `cancellationPct`/`cancellationPenaltyCents` for booked windows), and name `cancel_contractor_booking` as the cancel tool in that response.

## Checks that held

- Quotes are state-derived; caller offers below quote are refused and above-quote offers are echoed as ignored.
- Crew-day pool is per service, seeded, and finite; `CONTRACTOR_UNAVAILABLE` names a verified next week.
- Standing adjusts the usable share but never exceeds the physical pool.
- Cancellation charges the published 25% once and frees capacity.
- Immediate harvest/spray/till/tiling applies the real crop-state handlers; planting is book-then-plant; hauling is recorded-only.
