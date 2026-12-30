# 01 — Orientation

## Scope

Do `get_machinery_status` and `get_action_capacity` show condition, hours,
`outOfService`, and fleet-derived slots?

## Contract (docs)

- `lat.md/scheduler.md#Capacity`: `capacityResourcesForState` derives machines
  from the delivered, serviceable fleet; `get_action_capacity` reports the same
  slots dispatch books.
- `lat.md/machinery-labor.md#Machinery wear`: condition, engine hours, breakdown,
  grounding and repair are the wear-model facts an agent plans around.

## Source trace

- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` —
  `get_machinery_status` (order 43) projects per machine: `condition`,
  `engineHours`, `outOfService`, `grounded`, `delivered`, `readyTick`,
  `repairTimeDays`, `partsStatus`, `repairVendor`,
  `repairResumeWorkOrderIds`, `laidUp`, `layUpYearIndex`, `freezing`,
  `freezingBasis`, `coldStartRiskPct`.
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` —
  `get_action_capacity` (order 9) reads
  `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` and
  publishes `machines`, `schedulableMachines`, `boundMachines`,
  `trucks`, `crew`.
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` filters
  the fleet on `condition > 0`, `!outOfService`, `!machineLaidUpForYear`,
  `machineDelivered`, then subtracts `groundedMachineCountForState`.
- `src/farmbench/engine/observe.ts#buildObservation` exposes
  `capacity.machineSlots` / `totalMachines` / `outOfServiceMachines` /
  `lowConditionMachines` and `infrastructure.machines[]` (`condition`,
  `grounded`, `available`, `laidUp`) via
  `src/farmbench/engine/observe-views.ts` (capacity block ~L7920, machines
  ~L4002, `projectAssetWatch` ~L3644).

## Runtime evidence (seed 1)

`probes/probe-01-orientation-acquisition.seed1.ts`:

- `get_machinery_status` → `OK`, 10 machines, each with `condition` (65/55/65/…),
  `engineHours` (3200/5800/…), `outOfService: false`, `grounded: false`,
  `delivered: true`, `laidUp: false`, `freezing`, `freezingBasis`.
- `get_action_capacity` → `machines: 10`, `schedulableMachines: 10`,
  `boundMachines: 0`.
- `get_observation` → `capacity.machineSlots: 10`, `totalMachines: 10`,
  `outOfServiceMachines: 0`, `lowConditionMachines: 0`, and per-machine
  `infrastructure.machines[]` rows.

## What works

- Orientation is complete and consistent: both the fleet tool and the capacity
  tool publish the same 10 serviceable machines, and condition/hours/outOfService
  are visible.

## Gaps

- `get_action_capacity` has no `groundedMachines` / `laidUpMachines` /
  `outOfServiceMachines` breakdown; the agent sees `machines` fall but must call
  `get_machinery_status` (or read `observation.capacity`) to learn why. (See
  findings F5.)
- `get_machinery_status` does not publish any repair-spend/ledger readout; the
  agent must use `get_finance`. (F6.)
- `observation.infrastructure.machines[].available` uses `condition >= 40` and
  `!laidUp && !outOfService`; that is correct but the sibling
  `projectAssetWatch` row for a laid-up machine names `repair_machine` as the
  enabling tool (`observe-views.ts#projectAssetWatch` L3655-3665), not
  `unlay_machine`. (F5.)

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: orientation works; machine-slot cause is under-explained
