# Stage: capacity

Design intent read from `lat.md/scheduler.md` (Capacity, Scheduling loop, Crew
capacity caveat), `lat.md/machinery-labor.md` (Contractor capacity) and
`lat.md/simulation.md` (Phase clock).

## Scheduler capacity is owned fleet plus people

`src/farmbench/engine/scheduler/capacity.ts#CapacityResources` (54-83) is
`{crew, machines, trucks, nightLights?, effectiveCrewHoursFactor?,
fatigueMultiplier?, slipRisk?, sleepDebt?, overheadReserveHours?}`.
`#capacityResourcesForState` (362-427) derives:

- `crew = 1 + employed hands` (owner always counts, line 408);
- `machines` from delivered, serviceable, non-laid-up, not-grounded units,
  or `base.machines` when the farm owns none (391-413);
- `trucks` strictly from serviceable `grain_truck` units (400-402, 417).

`#DEFAULT_CAPACITY_RESOURCES` (86-90) is `{crew: 2, machines: 1, trucks: 1}` and
is a fallback, never a floor for trucks. `#phaseCapacity` (476-523) multiplies
phase window hours by crew/machine/truck counts; night field hours are zero
without installed lights (505-509). `#availableCrewHours` (616-628) subtracts
the phase share of the overhead reserve; `#schedulableCrewSlots` (700-713)
returns at least one crew slot while a positive reserve remains; and
`#overheadReserveHoursForState` (533-564) adds roster duties and subtracts net
automation savings with a `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY = 0.5` floor.

`src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (order 9)
publishes exactly these numbers: `crew`, `effectiveCrew`, `machines`,
`trucks`, `schedulableCrew`, `availableCrewHours`, `overheadReserveHours`.
There is **no contractor field** in that payload.

## Contractor crew-days are a parallel path

Nothing in `CapacityResources`, `phaseCapacity`, `availableSlotsFor`
(668-678) or `availableCrewHours` reads `contractor_booking` items or the
contractor pool. Contractor work therefore never consumes a scheduler slot:

- Immediate hire executes the field effect inline in the tool handler (see
  [stage-work-order-settlement.md](stage-work-order-settlement.md)) and needs
  no machine/operator binding.
- A booked window is settled by the Night pass, outside dispatch, and creates
  its own completed work order (`src/farmbench/engine/coop-system.ts`).

The consequence for the tested premise: a zero-owned-machine farm reports
`crew: 1` (owner), `machines: 1` (the `base` fallback, though no owned machine
exists to bind), `trucks: 0`. Scheduler slots therefore do not represent
contractor capacity at all - F-09-01 in
[findings-and-fixes.md](findings-and-fixes.md).

## Truck-slot bounds

`trucks` follows serviceable owned trucks only (`capacity.ts:400-402,417`), and
`src/farmbench/engine/scheduler/index.ts` counts bound truck slots against
that fleet. Contractor `hauling`/`trucking` hires do not consult truck slots:
the immediate path moves no grain (`recorded_only` in
`hire-contractor.ts:60-64`), and a booked haul settles cost only
(`coop-system.ts:812-830`). Grain movement remains with `haul_load` /
`schedule_delivery` / `sell_spot`, which are the paths bound to the owned truck
fleet. So a zero-truck farm can pay a contractor without gaining any grain
delivery capacity, and a zero-machine farm still has zero truck slots.

## Formula-derived zero-machine figures (not re-probed)

Assumptions: no wellbeing seam (fatigue multiplier 1), no chores, morning
phase (06:00-12:00, 6 window hours), reserve 0.5 h/day.

| Quantity | Value | Derivation |
|---|---|---|
| crew | 1 | `1 + 0 employed` |
| machines | 1 | `base.machines` when none owned |
| trucks | 0 | serviceable trucks |
| crewHours | 6 | `6 * ((1-1)*1 + 1)` |
| machineHours | 6 | `6 * 1` |
| truckHours | 0 | `6 * 0` |
| reserve share | 0.125 h | `0.5 * 6/24` |
| availableCrewHours | 5.875 h | `6 - 0.125` |
| schedulableCrew | 1 | slots while hours > 0 |

The `machines: 1` fallback is a reporting slot with no bindable machine behind
it; dispatch iterates `state.machinery.machines`, not the resource count.
