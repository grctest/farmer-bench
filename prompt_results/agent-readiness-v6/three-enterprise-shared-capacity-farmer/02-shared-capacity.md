# Stage 2 — Shared capacity

## Intended behaviour

`capacityResourcesForState` exposes one finite pool of hands, fleet hours and power so a second enterprise's work order really competes with the first.

## Trace

1. **Exposed** — `source-verified`.
   - Read tool `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:194`, `phase: '*'`): reports `crew`, `effectiveCrew`, `machines`, `trucks`, `boundMachines`, `schedulableCrew`, `availableCrewHours`, `overheadReserveHours`, `choreHoursReserved`, `workOrders`, `queued`, `active`, `pausedOrders`, `resumeTelemetry`.
   - Field-work tools (`plant_field`, `harvest_field`, `spray_field`, `fertilise_field`, `irrigate_field`, and `herd_work` musters) create/activate work orders against this pool.

2. **Reachable / derived** — `source-verified`.
   - `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (line ~350) derives `crew = 1 + employed`, `bindableCrew = 1 + hired.filter(workerAvailable)`, `machines` from the serviceable fleet (`condition > 0`, not `outOfService`, not laid up, delivered, catalog-aware yard filter) or `base.machines` when no machines exist, `trucks` only from serviceable `grain_truck` units, `nightLights` from the `lighting` control, and fatigue/slip/sleep-debt multipliers.
   - `DEFAULT_CAPACITY_RESOURCES` (`capacity.ts:88`) is `{ crew: 2, machines: 1, trucks: 1 }`. `capacityResourcesForState` spreads `base` then **always overwrites `crew` with `1 + employed`**, so `base.crew` never contributes. That is **TESC-02**.
   - `phaseCapacity` (`capacity.ts:470`) multiplies `windowHours` by crew/machine/truck counts; `fieldHours` is the daylight overlap and `nightLights` gates night field work; `resolveOverheadReserveHours` (`capacity.ts:826`) holds back a minimum reserve and `crewSlotsAfterReserves` (`capacity.ts:764`) / `availableCrewHours` (`capacity.ts:611`) convert it to schedulable hours.

3. **Executed** — `source-verified`.
   - `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:2299`) derives `resources` and `phaseCapacity` **once per tick**, so the snapshot, the reserve hold and dispatch agree with `get_action_capacity`.
   - `runScheduler` (`index.ts:662`) computes `effectiveResources = capacityResourcesForState(state, resources, equipment)`, `reserveHours = resolveOverheadReserveHours(...)`, `crewAfterReserve`, `crewHoursBudget = crewAfterReserve.crewHours`, and `remainingCrewHours = crewHoursBudget` (line 810). Each progressed order decrements the single `remainingCrewHours` (line 1208) and per-order hours are capped at `remainingCrewHours / availableSlots`. There is exactly one shared budget object.
   - `operatorQualifiedForOperation` (`index.ts:275`) and fatigue/ill/injured checks gate each bound operator.

4. **Not a single pool: independent budgets** — `source-verified`.
   - `herdWorkPhaseHours` (`src/farmbench/engine/herd-work.ts:219`) re-derives its own budget from `capacityResourcesForState`/`phaseCapacity`/`availableCrewHours` and subtracts only **completed herd-work sessions whose `completedPhaseKey` matches the current phase**. It does **not** subtract work-order hours already progressed this phase; conversely `runScheduler` does **not** subtract completed herd sessions (its `herd_work` branch at `index.ts` leaves the anchor order active and `continue`s). The two can each spend the full phase budget → **TESC-03**.
   - Routine direct chores bypass the crew pool: `recordDirectHerdChore` (`herd-work.ts:139`) keeps a per-herd `directChores[herdId]` counter with `HERD_CHORE_PHASE_CAP = 8` and charges `herdChoreOvertimeCostCents()` in cash after the cap; `APIARY_CHORE_PHASE_CAP = 8` (`src/farmbench/engine/apiary-gates.ts:32`) gates apiary chores the same way. `get_action_capacity` explicitly labels both `directCharge: true` ("bee chores mutate apiary state directly and do not bind crew slots"; "routine livestock care is immediate"). `dailyLaborCycle` (`src/farmbench/engine/labor-system.ts:165`) caps worker shift hours at 1.5× and raises fatigue, but direct chores and apiary harvest labour never call it for booked hours → **TESC-04**.
   - Power is not in `CapacityResources`: the interface (capacity.ts:45) has no power field. The power budget is a separate seam (`src/farmbench/engine/power-system.ts#installedAutomationLoadKw` vs `#powerAvailable`/`#generatorUsable`), and greenhouse/cooler energy is cash-only → **TESC-06**.

5. **Effective / observable** — `source-verified` for structure only.
   - `get_action_capacity` publishes `schedulableCrew`, `crewHours`, `boundMachines`, `boundMachines`, `choreHoursReserved`, `apiaryChoreCapacity`, `livestockChoreCapacity`, `queued`/`paused`/`active` counts and owner status.
   - White-box capacity explanation exists through `capacityTruthView` / `governingConstraintForWorkOrder` (`capacity.ts#capacityTruthView`), which reports the limiting constraint (`implement`, `tractor`, `crop-scope`, `fuel-buffer`, `crew`, `machine`).

6. **Settled / durable** — `source-verified`.
   - Capacity is a per-tick derivation, not persisted state; the persistent facts it reads (`labour.workers`, `machinery.machines`, `WellbeingState`, `security.controls`) are all validated by state invariants.

7. **Repeatable / economical** — not established (no runtime probe).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `capacityResourcesForState` derives crew, fleet, trucks, lights and fatigue from state | `source-verified` | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| `base.crew` is ignored because `crew: 1 + employed` always overwrites it (TESC-02) | `source-verified` | `capacity.ts:88`, `capacity.ts:395-400` |
| `phaseCapacity` derives a single window/daylight crew/machine/truck hour set | `source-verified` | `capacity.ts#phaseCapacity` |
| `runScheduler` spends one `remainingCrewHours` budget across all progressed orders | `source-verified` | `src/farmbench/engine/scheduler/index.ts:810`, `:1208` |
| `createSchedulerSystem` derives capacity once per tick and matches `get_action_capacity` | `source-verified` | `scheduler/index.ts:2299`, `tools/registry/scheduler.ts:194` |
| Herd musters re-derive their own budget and ignore work-order progress (TESC-03) | `source-verified` | `engine/herd-work.ts#herdWorkPhaseHours` |
| Direct dairy/apiary chores use per-entity caps and cash overtime instead of the crew pool (TESC-04) | `source-verified` | `engine/herd-work.ts#recordDirectHerdChore`, `engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP` |
| Power is not part of `CapacityResources`; power is a separate seam (TESC-06) | `source-verified` | `capacity.ts#CapacityResources`, `power-system.ts` |
| A second enterprise's work order reduces the first's remaining crew hours at runtime | not established | no runtime probe |

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass (`get_action_capacity`, work-order tools) |
| Reachable | Pass (no hidden state for the bucket itself) |
| Executed | Not runtime-probed; source shows one budget for work orders |
| Effective | Partial — work-order budget is shared, but herd-muster/direct-chore/dairy/apiary budgets are not (TESC-03, TESC-04) |
| Observable / recoverable | Pass (`get_action_capacity` labels the direct-charge behaviour) |
| Settled / durable | N/A (derived per tick); inputs are invariant-checked |
| Repeatable / economical | Not established |

