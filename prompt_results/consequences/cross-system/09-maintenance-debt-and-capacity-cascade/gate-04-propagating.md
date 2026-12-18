# Gate 04 - Propagating

**Gate goal:** a failure reaches the paired machine, queued work, fields, crops, crew, contractors, fuel and shared capacity via real callers.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | Work-order dispatch (`activate_work_order`, `resume_work_order`), `hire_contractor`, `refuel`, `manage_shop`, `repair_machine` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; the contractor tools (`hire_contractor`, `cancel_contractor_booking`) are additionally gated by `externalLaborAllowed` in `#availableToolsForState` (`registry.ts:1071-1073`) |
| Handler | `src/farmbench/tools/registry/scheduler.ts:340-382`, `:1312-1476`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` |
| Engine mutation | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:343-408`), `#phaseCapacity` (`:457-504`), `#availableSlotsFor` (`:652-662`); `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:655-1580`); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Scheduler / Night caller | Scheduler tick (systems order `climate, events, scheduler, agronomy, ..., machinery, labor, markets, ..., finance` in `src/farmbench/engine/systems.ts:152-219`), then machinery, then finance |
| Persisted state | `workOrders[].status/pausedReason/machineId/operatorId`, machine `outOfService/condition/fuelTankL`, `contractorCapacityPct`, contractor bookings in `scheduled`, `trucks` count derived from the fleet |
| Observation / alert | `CAPACITY_SHORTFALL` (enabling `hire_contractor`, `scheduler/index.ts:1386-1401`); `MACHINE_GROUNDED` / breakdown pauses; `pausedWorkOrders` in the logistics observation (`observe.ts:334-345`); `assetWatch` machine rows (`observe-views.ts:2544-2569`); `shopAlerts` replacement cover |
| Recovery action | Repair/service to restore the unit; `hire_contractor` for the starved operation; rebind to a second capable machine; `refuel` |
| Buyer / disposal gate | n/a for propagation; sale is gate 08 |
| Ledger / NAV settlement | Contractor hire posts its locked cost; a starved order produces no revenue; the second unit's wear posts repairs cash and condition loss |
| Exact source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Evidence class | source-verified |

## Traced propagation paths

1. **Down unit -> slot loss.** `#capacityResourcesForState` filters `serviceable` on `condition > 0`, `!outOfService`, `!machineLaidUpForYear`, `machineDelivered`, and subtracts `groundedMachineCountForState` (`capacity.ts:372-398`). A broken or grounded machine therefore leaves `resources.machines`; a down `grain_truck*` leaves `resources.trucks` (so haul/transport/unload orders stay queued at `scheduler/index.ts:1257-1262`).
2. **Broken order -> crew slot held.** A `paused_operator` order still holds its operator (`work-orders.ts#orderHoldsOperator`, `:1788-1795`), so `boundOperatorIds` counts it against `bookingCrewSlots` in `availableSlotsFor` at `scheduler/index.ts:782-788` and `:1264-1271`. Nightly release (`carry-over.ts#nightlyOperatorRelease`, `:473-479`) and preemption are the escape valves; `resumeTelemetry.idleWhilePausedHours` records it (`scheduler/index.ts:2391-2393`).
3. **Queue stall -> named fallback.** When no free qualified operator/machine exists the queued order stays queued and emits `CAPACITY_SHORTFALL` naming `hire_contractor` (`scheduler/index.ts:1386-1401`).
4. **Second unit wears faster.** If dispatch binds another capable unit, that unit progresses the order, and the machinery pass charges it wear, engine hours and breakdown hazard in the same tick (`machinery-system.ts:308-529`).
5. **Shared contractor pool.** `BASE_POOL_CREW_DAYS` is per service and `#contractorPoolCrewDays` is seeded per service (`contractor-capacity.ts`, committed-artifact `lat.md/machinery-labor.md:83-87`), so custom drilling and custom planting do not share one pool.
6. **Fuel stock.** Yard diesel is shared across machines; a dry machine pauses and `refuel` draws the same yard lot (`machinery-system.ts:413-420`; `machinery-logistics.ts:991-1126`).
7. **Parlor loss -> dairy capacity.** `#parlorHoursForState` returns zero hours when no serviceable parlor or robotic milker exists (`capacity.ts:415-437`), and dairy collect is gated on a delivered parlor (`lat.md/machinery-labor.md:150`).
8. **Missed window -> no crop.** A paused planting order past its window is cancelled by `#autoResumeDecision` (`carry-over.ts:692-699`); the field stays unplanted, so no growing-crop value is created. Transplant batches are restored (`carry-over.ts:750-796`).

## Counterexample (partial propagation)

`capacityResourcesForState` counts **service-overdue** machines (and lease-expired machines) as machine slots even though `#machineCapabilityVerdict` refuses them with `DUE_SERVICE` / `MACHINE_NOT_DELIVERED` (`machine-capability.ts:246-256`, `:154-172`). `capacityTruthView.dispatchSlots` (`capacity.ts:1039-1083`) inherits the overcount. The loss is still real at dispatch (the machine cannot bind), but the capacity readout overstates slots - the opposite of a phantom backfill.

## Verdict

**PASS with a readout caveat.** Real callers propagate machine loss into slots, queued work, crew hold, contractor fallback, fuel stock and dairy hours. The only defect is that the slot count includes units the capability gate refuses.
