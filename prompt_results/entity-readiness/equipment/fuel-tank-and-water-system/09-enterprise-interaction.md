# Stage 9 — Interaction with crops, livestock and storage

**Stage verdict: Fully functional.**

## Public tool / action and schema

- Field work: `plant_field`, `harvest_field`, work-order activation (`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`), `haul_load`/`schedule_delivery`/`settle_elevator` (`src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`).
- Livestock: `manage_livestock action:'water'`, `manage_water_ops action:'trough'|'heater'`; herd status `get_herd_status` publishes care ages and neglect through `src/farmbench/engine/care.ts#careStatus`.

## Handler → engine mutation → persisted state

- A dry tank stops work: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` returns `FUEL_EMPTY`/`FUEL_REQUIRED`; `#activateOperationWorkOrder` re-derives it at activation; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` pauses an active order when its machine runs dry (`machinery-system.ts#createMachinerySystem` sets `dry`), and `src/farmbench/engine/scheduler/capacity.ts#capabilityConstraint` reports `fuel-buffer` as the governing constraint. `runTick` carries this into work-order completion because completion is gated by the scheduler/machinery passes.
- Frozen water causes refusal/condition loss: `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` emits a named night notice and `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`/`#waterAvailabilityForHerd` derive `waterSufficiency` from freeze/quality/trough sizing, scaling health/condition and dairy yield; `src/farmbench/engine/livestock-tick.ts` passes it into `settleMortality` and herd detail.
- Same litre not burned and resold: yard diesel is inventory lots consumed via `consumeDiesel` (removes the lot quantity) for burns; a `sell_structure` of `fuel_tank` is blocked while a `fuel_delivery` is in transit (`src/farmbench/tools/registry/structures.ts#structureInUse` line ~106–115) and while inventory occupies the structure; `fuelLotExitGate` enforces diesel-only grade/contamination on every named outlet.
- Hauling fuel reaches delivered grain cost: `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` prices work-order burn with `dieselQuoteCentsPerL`/`deliveredFuelPriceCentsPerL` and posts it to the ledger; elevator sale nets published handling/freight separately through `src/farmbench/engine/elevator.ts#buildSettlementTicket`, so the cost is in the books rather than caller-supplied.
- Outage codes are specific and non-destructive: `FUEL_EMPTY`, `FUEL_RESERVE_LOW`, `WATER_SYSTEM_FAILED`, `STOCK_WATER_FROZEN`, `STOCK_WATER_PUMP_FAILED` all carry an `enablingTool` and leave state unchanged on refusal.

## Scheduler / Night caller

`src/farmbench/engine/tick.ts#runTick` canonical order (`scheduler` → `agronomy` → `livestock` → `machinery` → `finance` → `observation`) carries fuel/water effects into work-order completion and herd detail; `src/farmbench/engine/labor-system.ts#createLaborSystem` collects the nightly water-operations pass on all farms.

## Observation / alert / ledger / NAV

`get_herd_status` publishes care ages/neglect; `get_observation` publishes fuel reserve and yard levels; work-order fuel costs post once to the ledger; herd condition changes flow into `scoring.ts` herd-condition adjustment.

## Exact source symbol

`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` · `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` · `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` · `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd` · `src/farmbench/tools/registry/structures.ts#structureInUse`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Dry tank stops/throttles field work | source-verified | `machineCapabilityVerdict`, `capacity.ts`, scheduler pause | Pass |
| Frozen water causes refusal/condition loss | source-verified | `herdHasTickReserves`, `herdSufficiency` | Pass |
| Same litre not burned and resold | source-verified | `consumeDiesel`, `structureInUse`, `fuelLotExitGate` | Pass |
| Hauling fuel reaches delivered grain cost | source-verified | `postWorkOrderCosts` state-derived quote | Pass |
| Specific non-destructive outage codes | source-verified | named codes with enabling tools | Pass |

Back to the [pack index](README.md).
