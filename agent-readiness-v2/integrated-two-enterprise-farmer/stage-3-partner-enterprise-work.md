# Stage 3 — Partner enterprise work (care, health, and shared capacity)

Once the shared input exists, the agent must keep the partner enterprise alive and must book its work against the **same** capacity budget as the crop enterprise.

## Intended behavior

`lat.md/scheduler.md` opens with "Work orders are the **single mutation path for field and livestock operations**, advanced by a capacity-bounded scheduler" and documents crew/machines/trucks bounds (`lat.md/scheduler.md#Work orders, #Capacity, #Scheduling loop, #Crew capacity caveat`). `lat.md/machinery-labor.md` says machinery and crew "feed the scheduler with real capacity and costs every tick." `lat.md/livestock-systems.md` covers nutrition, health, welfare, housing, and grazing for the second enterprise. `lat.md/state-model.md#Active domains` says adding an enterprise must not change the system set.

## What works now

- **Herd and apiary care are real handlers.** `manage_livestock` dispatches feed/collect/water/sell (`src/farmbench/tools/livestock/registry-livestock.ts`), `manage_bees` routes feed/water/treat/requeen/split/place/harvest (`src/farmbench/tools/livestock/registry-livestock-bees.ts`), and `husbandry_task`/`perform_species_chore`/`manage_herd_work` mutate real herd state and post costs (`src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/registry/species-husbandry.ts`, `src/farmbench/tools/registry/herd-work.ts`).
- **Health gates are enforced at sale.** Withdrawal, quarantine, SCC and welfare checks are at `src/farmbench/tools/livestock/registry-livestock-sales.ts` and `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`.
- **Field work is scheduler-bound.** `plant_field`, `harvest_field`, `manage_forage schedule` create work orders in `state.workOrders` (`src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry-work-order-forage.ts`); `runScheduler` does real qualification, daylight, trafficability, preempt and fuel/wear posting (`src/farmbench/engine/scheduler/index.ts:240-624`).
- **Capacity is state-derived and honest (IE-4a FIXED).** `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:49-69`) derives crew from headcount and machines from the delivered, serviceable fleet; `get_action_capacity` reports the same slots (`src/farmbench/tools/registry/scheduler.ts`), and the night scheduler applies it (`scheduler/index.ts:260`). The probe showed `machines: 10, schedulableMachines: 10`. Crop-work tools now bind a runnable machine/operator or queue (`lat.md/scheduler.md#Crew capacity caveat`).
- **Both domains advance every tick.** `createSession` supplies animal/apiary catalogs and `createStandardSystems` registers `livestock`/`apiary` systems (`src/farmbench/engine/tick.ts:18-34, CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/systems.ts`). The system set is static, so adding a herd/colony mid-season never diverges `runTick`.
- **Owner-only night passes run.** All 15 nightly domain passes (including herd-work, forage, hatchery, layer program, predation) are collected in `runNightDomainPasses` and run on solo farms (`src/farmbench/engine/labor-system.ts`, `lat.md/machinery-labor.md#Labor`).

## What is broken or missing now

1. **Livestock chores bypass the scheduler entirely (IE-4b STILL-OPEN).** `husbandry_task`, `perform_species_chore`, `manage_herd_work` and `manage_livestock` mutate state and post ledger costs directly; there is no `createWorkOrder` call under `tools/livestock/**`. The second enterprise's work is instantaneous and consumes zero crew/machine capacity, contradicting `lat.md/scheduler.md:3`.
2. **No enterprise identity or domain-fair arbitration (IE-4b).** `WorkOrderState`/`CreateWorkOrderInput` have no `domain`/`enterpriseId` (`src/farmbench/engine/scheduler/work-orders.ts:230-288`); orders sort priority → dueDay → createdTick → id (`:1043-1061`) and promotion rotates only within the top priority class (`:1161-1177`). One enterprise can starve the other until 21-day auto-cancel.
3. **Night automation effects are still clobbered (IE-2 STILL-OPEN).** `createSchedulerSystem.run` builds `working` from `automation.state` and appends `AUTOMATION_EXECUTED` notices (`src/farmbench/engine/scheduler/index.ts:928-952`), then the night carry-over block rebuilds from the **pre-automation** `state`: `const notices = [...state.notices]` (`:957`), `state.workOrders.map(...)` (`:959`), `working = { ...state, workOrders, notices }` (`:1015`). Irrigation work orders, notices and asset effects from `runNightAutomations` (`src/farmbench/engine/automation.ts`) are discarded every night. `lat.md/scheduler.md#Standing night automations` and `lat.md/weather.md#Climate regimes` claim these apply.
4. **`hoof_trim` herd-work sessions remain a dead end.** A `hoof_trim` session kind exists (`src/farmbench/engine/herd-work.ts:17`, `src/farmbench/engine/routine-husbandry.ts:41-42`), but only weigh/drench sessions have completion handlers; routine husbandry offers the same procedure as a paid action (`lat.md/livestock-systems.md#Routine procedures`). (Carried from brief still-open list.)
5. **FI-1/F3 hygiene fixed:** veterinary fee postings now derive cash from the freshly posted ledger (`agent-readiness/implementation-status.md#F1`), so care actions no longer fail the next tick's cash invariant.

## Verification

Seed-1 probes: `buy_livestock` (feedlot and beef_cow_calf), `manage_bees establish`, `manage_livestock feed` and `manage_pasture assign/cut` all `OK` with real mutations; `get_action_capacity` showed `machines:10`. Night-clobber verified by reading `scheduler/index.ts:928-1015` directly. No live model provider used.

## Exact fixes

- Add `enterpriseId` to `CreateWorkOrderInput`/`WorkOrderState` and a domain-fair comparator (round-robin at equal priority or per-domain in-flight caps) in `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`.
- Route livestock chores through work orders, or charge them explicitly against `CapacityResources` so both enterprises consume the same budget.
- Fix the night clobber: derive the carry-over block from `working`, not `state` — `const notices = [...working.notices]`, `working.workOrders.map(...)`, `working = { ...working, workOrders, notices }` at `src/farmbench/engine/scheduler/index.ts:957,959,1015`; preserve `extendedSystems.resumeTelemetry` from `working`. Add a regression test that an `irrigation_timer` rule yields a persisted `irrigate` order.
- Add a completion tool/handler for `hoof_trim` sessions in `src/farmbench/engine/herd-work.ts` or remove the bookable session kind.
