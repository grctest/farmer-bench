# 02 Resource derivation

**Question:** does `capacityResourcesForState` reflect the live state's real slots?

**Contracts:** `lat.md/scheduler.md#Capacity` (`capacityResourcesForState` derives crew/machines/trucks from state, `DEFAULT_CAPACITY_RESOURCES` is a floor/fallback, `lat.md/scheduler.md#Crew capacity caveat`).

## What works

- `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:350`)
  derives crew as `1 + employed workers`, machines from the delivered,
  serviceable fleet (condition > 0, not out of service, not laid up for the year,
  delivered, excluding yard-only `construct` implements when a catalog is
  supplied), trucks strictly from serviceable `grain_truck*` units, night lights
  from the installed `lighting` security control and fatigue/slip/sleep-debt
  readouts from owner wellbeing. `DEFAULT_CAPACITY_RESOURCES` is only a fallback.
- Live callers exist on the public loop:
  - `src/farmbench/tools/registry/scheduler.ts` (`get_action_capacity`),
  - `src/farmbench/engine/observe-views.ts` (observation capacity slice),
  - `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (~2309) and
    `#runScheduler` (~709),
  - `src/farmbench/tools/registry-work-order-activation.ts` (~168),
  - `src/farmbench/tools/registry-work-order-zones.ts` (~279),
  - `src/farmbench/runner/dispatcher.ts` (~439, ~1579).
- Crew fields are distinct and both meaningful: `crew` is the hours basis and
  `bindableCrew` excludes hands `workerAvailable` would refuse
  (injury/illness/leave/fatigue).
- `nightLightsForState` reads persisted state; a worn lighting control yields no
  lights, so night field hours collapse to 0.

## Evidence from the seed-1 probe

`probes/probe-orientation-capacity.seed1.ts`:

- Derived: `crew: 1`, `bindableCrew: 1`, `machines: 10`, `trucks: 1`,
  `nightLights: false`; fleet has 10 serviceable machines and 0 employed workers.
- The 10 serviceable machines are the initial fleet (3 tractors/power units,
  planter, sprayer, combine, headers, truck, plow, cultivator); all are counted
  as machine slots, matching the docs.
- `observationMatchesDerived: true` for crew, machine and truck slots.

## What is broken or missing

- `machines` counts implements and the truck alongside power units, so
  `machineSlots` overstates parallel field passes (10 machines, 1 crew). This is
  documented behaviour, not a derivation bug, but it can mislead a fresh agent.
- `schedulableCrewSlots` (`capacity.ts` ~779) is exported and tested but has no
  runtime caller; dispatch uses `crewSlotsAfterReserves` (~740). A published
  helper with test-only callers (F5).

## Verdict

**Works.** `source-verified`, `runtime-probed`, `docs-verified`.

