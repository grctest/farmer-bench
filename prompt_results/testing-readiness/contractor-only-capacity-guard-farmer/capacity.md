# Capacity

**Verdict: SPLIT — contractor-pool capacity GUARDED, scheduler capacity UNGUARDED for this persona.**

## Design intent

`lat.md/scheduler.md#Capacity` says crew, machines and trucks bound how much work a phase can absorb; `phaseCapacity`, `availableCrewHours`, `schedulableCrewSlots` and `overheadReserveHoursForState` convert resources into slots, and "truck slots are bounded against the `trucks` fleet — the scheduler never converts bushels into capacity" ([[lat.md/scheduler.md#Capacity]]). `lat.md/scheduler.md#Crew capacity caveat` says capacity is derived from employed hands and the delivered, serviceable fleet, and that `get_action_capacity` reports the same slots. `lat.md/machinery-labor.md#Contractor capacity` separately says custom work is capacity-bounded by a crew-day pool.

## Source trace

- `src/farmbench/engine/scheduler/capacity.ts`: `DEFAULT_CAPACITY_RESOURCES` `:34` (crew 2, machines 1, trucks 1); `capacityResourcesForState` `:49` derives `crew = max(base.crew, 1+employed)` and `machines = max(base.machines, serviceableMachines)`; `phaseCapacity` `:83`; `overheadReserveHoursForState` `:124`; `availableCrewHours` `:164`; `schedulableCrewSlots` `:184` holds one crew slot back while the reserve is positive.
- `src/farmbench/tools/registry/scheduler.ts:105` (`get_action_capacity`) reports `crew`, `machines`, `trucks`, `schedulableCrew`, `schedulableMachines`, `boundMachines`, `availableCrewHours`, `overheadReserveHours` — all from owned resources. **No contractor slot or crew-day field exists.**
- `src/farmbench/engine/scheduler/index.ts:243` `runScheduler` computes `availableSlots` from `effectiveResources.machines - boundMachineIds(...)` and `effectiveResources.crew - boundOperatorIds(...)` (`:324-330`); `boundTruckSlots` `:230` and the truck bound at `:453, :484, :709-760` are intact.
- Contractor side: `src/farmbench/engine/contractor-capacity.ts:90` `contractorPoolCrewDays`, `:265` `bookContractor`, `:327` `contractorAdjustedRemainingPct`, `:360` `applyContractorBookings`, `:379` `reputationAdjustedContractorCapacityPct`. `src/farmbench/tools/registry/machinery.ts:66` `bookedCrewDaysForWeek` reads booked crew-days from `state.scheduled` `contractor_booking` items; `:82` `contractorContext` adds the `contractor` reputation score.

## Observed (seed 1)

| Probe | Result |
|---|---|
| Opening `get_action_capacity` | `crew: 2`, `machines: 10`, `trucks: 1`, `schedulableCrew: 1`, `schedulableMachines: 10`, `overheadReserveHours: 1.36`, `availableCrewHours: 11.66`. |
| **Zero-machine** `get_action_capacity` | `crew: 2`, `machines: 1` (the base floor), `trucks: 1`, `schedulableCrew: 1`, `reserve: 0.86`, `availableCrewHours: 11.785`. No contractor capacity is reported. |
| `capacityResourcesForState(zero)` | `{crew:2, machines:1, trucks:1}`; `schedulableCrewSlots(2, 0.86) = 1`. |
| `get_machinery_status` contractor quotes (zero-machine state unchanged) | `till`: pool 26, booked 4 → remaining 84.62%, quoted 2589; `plant`: 88.46%; `drill`: 95%; all services `nextAvailableWeek: 0`. |
| First `combine_harvest` booking week 31, 20 ac | `OK`, remaining 14.29%, `crewDays: 2`. |
| Second identical booking same week | `CONTRACTOR_UNAVAILABLE` — pool now drawn down by the first booking. |
| After cancellation | Booking item removed from `state.scheduled`; `bookedCrewDaysForWeek` returns to its prior value, so remaining capacity is restored (code-traced; direct runtime re-quote of week 31 needs runtime confirmation because the market view only exposes the current week). |

## Important nuance

The prompt's section 3 claim — "`get_action_capacity` and `schedulableCrewSlots` reflect contractor slots, not owned machines; truck-slot bounds still apply" — is **false in the first half**. They reflect owned crew and owned machines only; a zero-machine farm gets a 1-machine floor and 1 schedulable crew slot regardless of how much contractor capacity exists. Truck-slot bounds do still apply (`boundTruckSlots`, `src/farmbench/engine/scheduler/index.ts:230`).

## Relevance to agent-readiness-v2

`agent-readiness-v2/README.md#Cross-cutting state in v2` lists "work orders bind or queue with state-derived capacity" as FIXED, but that fix is specifically the owned-fleet capacity in `capacityResourcesForState`. The v2 custom-hire audit's **F5/F6** ("invisible contractor market", "stateless capacity") are now substantially addressed on the **contractor** side (`contractorContext`, `bookedCrewDaysForWeek`, market view in `get_machinery_status`) while the **scheduler** capacity view remains silent about contractors — an agent reading `get_action_capacity` still cannot see its real field-work ceiling.

## Assessment

- **Guarded:** contractor weekly pool drawdown and rejection; state-derived crew and truck-slot bounds; one-slot overhead reserve.
- **Unguarded:** scheduler capacity does not include contractor slots; the zero-machine persona is shown a misleading 1-machine/1-crew capacity that does not represent its actual (contractor-mediated) through-put.
