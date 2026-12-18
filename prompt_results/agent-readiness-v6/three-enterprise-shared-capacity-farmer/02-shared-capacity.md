# Stage 2 - Shared capacity

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

## What the agent must be able to see

A single finite pool of hands, fleet hours and power that all three enterprises draw from, so a
dairy work order really competes with a greenhouse or apiary work order. This is the strongest
stage in the strategy: `capacityResourcesForState` returns **one** `CapacityResources` for the
whole farm, with no `enterpriseId`/domain parameter and no per-enterprise grouping. It derives
crew as `1 + employed hands`, machines from the serviceable delivered fleet, trucks from
serviceable `grain_truck*` units, and night-work eligibility from one global `nightLights` flag
(`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`:343-408, crew 389,
machines 391-394, trucks 398, night lights 400). A greenhouses field and a dairy herd add no
independent slots; hiring a hand or buying kit raises the one shared budget for every enterprise.

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Read capacity | `get_action_capacity` (read-only, phase `*`, no declared input schema; read-tool allowlist keys) | one entry in `schedulerToolEntries` (order 9, domain `scheduler`, action `capacity`); `registry.ts#availableToolsForState` admits it in every phase | `tools/registry/scheduler.ts` handler calls `capacityResourcesForState(state, context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES, context?.catalog?.equipment)` (201-205) | none (read) | reads the same function the scheduler and dispatcher use | `state.labour?.workers` employed set, `state.machinery.machines`, wellbeing seam | returns crew, effectiveCrew, machines, trucks, schedulableCrew/Machines, queue/paused/active depth, apiary & livestock chore capacity (265-335) | none (read) | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`:194-335 | source-verified |
| Derive one pool | not a tool | imported directly by dispatch, Night, public tools and dispatcher context | `capacityResourcesForState` | none (pure derivation) | `runScheduler` (index.ts:676), `createSchedulerSystem` (2292), dispatcher context (dispatcher.ts:1539) | one `CapacityResources` value; `sleepDebt` clamped by `CAPACITY_SLEEP_DEBT_CAP` (100) | `capacityTruthView` / `governingConstraintForWorkOrder` explain one order's limiting resource (capacity.ts:1039-1083, 933-1013) | none | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`:343-408 | source-verified |
| Phase/daylight gate | no public action; folded into `get_action_capacity` | phase `*`; `manage_work_windows` (domain `observe`, phase `M/A/E`) exposes smoke/lightning windows | `phaseCapacity` + `daylightHoursForRunDay` + `overlapWithDaylight` | none | dispatch `workWindowGateForDispatch` (index.ts:598-610), resume revalidation (1821-1826, 1923-1928) | one global `SimClock` + one `nightLights` flag; `state.extendedSystems.workWindow.today` | `workWindowAlerts` via `manage_work_windows action:read`; `assessWorkWindow` | none | `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`:462-500 / daylight 483-490; `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`:340-354 | source-verified |
| Labour cycle | no public tool | single live caller in the labour Night system | `dailyLaborCycle(worker, bookedHours)` caps at `shiftHours × 1.5`, applies fatigue/overtime (164-196) | mutates each worker's fatigue/pay readout (771-777) | `createLaborSystem.run` gated by `isNight && healthy && bookedHours > 0` | one farm-wide `state.labour.workers` list; hours aggregated from all `state.workOrders` plus chores (585-622) | crew-readiness observation, `crewHint → hire_worker` | pay accrues to `wagesPayableCents`; `pay_payroll` is the single cash debit | `src/farmbench/engine/labor-system.ts#dailyLaborCycle`:164-196 / call 771-777; `systems.ts:193` | source-verified |
| Shared power budget | `register_infrastructure_asset` (`assetId`/`asset_id`, `kind`), `refuel_generator` | one entry each; generator install wired at `tools/registry/infrastructure.ts:229-236` | `installGenerator(state, kw, fuelL)` | writes `state.extendedSystems.power.generatorKw/FuelL` (488-490) | `advancePowerNight` fuel burn on outage nights (361-434) | one farm-wide `PowerState`; `generatorInfrastructureFactor` condition gate (125-136) | power-availability bucket via `applyPowerAvailabilityBucket` (opt-in flag) | generator fuel posted once farm-level (378-391) - see stage 4 | `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`:103-104 / `#installGenerator`:477-521 | source-verified |
| Fallback constant | not exposed | default `base` argument of `capacityResourcesForState` | `DEFAULT_CAPACITY_RESOURCES` = `{crew:2, machines:1, trucks:1}` (81-85) | none | only reached by callers that pass no `FarmState` (none in dispatch/Night/tools) | crew always overwritten by `1 + employed` (389); machines used only when fleet empty (392-394); trucks never read (398) | `get_action_capacity` reports derived crew, never `2` | none | `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`:81-85 | source-verified (TESC-02) |

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | `get_action_capacity` is the single agent-facing exposure of `capacityResourcesForState`; no duplicate capacity registry file exists. |
| Reachable | Pass (source) | Phase `*`, no prerequisite, no hidden state needed; dispatcher injects state-derived `capacityResources` into every handler (`dispatcher.ts:1539-1543`), so callers cannot forge a capacity number. |
| Executed | Not verified | No probe; source shows capacity consumed by dispatch, Night, tools and observability with many live callers. |
| Effective | Pass (source) | `phaseCapacity` derives `crewHours`/machine/truck slots from the shared pool; `orderSquadSlotClaims` (capacity.ts:696-744) deals a fair floor per squad before second slots. |
| Observable / recoverable | Pass (source) | `capacityTruthView`, `governingConstraintForWorkOrder`, `get_action_capacity` disclose the binding constraint; hiring/buying raises capacity and repairing auto-resumes paused orders. |
| Settled / durable | Pass (source) | Capacity is derived from persisted payroll/fleet state every tick; no capacity value is persisted as a mutable phantom slot. |
| Repeatable | Pass (source) | Pure derivation from state; second cycle reads the same seam. |
| Economical | Not established | No fixed-seed run executed; reference-year artifact unprofitable on all seeds (**committed-artifact**). |

## Notes

- "One finite pool, not three independent ones" is **source-verified**: the function signature
  `(state, base, catalog?) => CapacityResources` has no enterprise argument and loops over no
  enterprise set. The only per-enterprise-looking readouts (`apiaryChoreCapacity` with
  `directCharge: true` at scheduler.ts:298-307, `livestockChoreCapacity` at 308-323) explicitly
  state these chores mutate their own seams and **do not bind crew slots** - they are readouts,
  not capacity partitions.
- `DEFAULT_CAPACITY_RESOURCES.crew = 2` is a live constant but its `crew` value is never the
  effective crew in any run with a real `FarmState` (TESC-02, Low). `lat.md/scheduler.md:49,174`
  describes it as a fallback/floor, so this is localized constant/doc drift, not a core-loop
  failure.
- No Critical/High finding in this stage.
