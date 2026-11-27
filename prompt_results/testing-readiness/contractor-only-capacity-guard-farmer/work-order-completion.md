# Work-order completion

**Verdict: PARTIAL.** Contractor harvest and till settle through the same crop/field completion handlers as owned-machine work and post real costs, but future `contractor_booking` items are only payables — no system turns them into work orders — and planting/spraying cannot complete on a zero-machine farm.

## Design intent

`lat.md/scheduler.md#Work orders` makes work orders the single mutation path for field work and names `createWorkOrder`/`advanceWorkOrder`/`completeWorkOrder` ([[lat.md/scheduler.md#Work orders]]). `lat.md/scheduler.md#Scheduling loop` says `runScheduler` posts fuel and wear and gates crop completion. `lat.md/crops.md#Crop development` names `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` as the settlement path for plant, spray, fertilize and harvest orders. `lat.md/crop-operations.md#Harvest logistics` mentions `bookCustomCrew` as a priced non-overlapping custom harvest window.

## Source trace

- `src/farmbench/engine/crop-completion.ts:1097` `applyCropWorkOrderCompletion` dispatches by `effectData.kind` to plant/spray/fertilize/irrigate/harvest/fertilize/lime/terminate handlers (`:1105-1192`).
- `src/farmbench/engine/scheduler/index.ts:243` `runScheduler` advances bound orders and calls crop completion for finished orders (`applyCropWorkOrderCompletion` call site inside the scheduler), enforcing machine/operator/truck slots (`:324-330`, `:453-484`).
- `src/farmbench/tools/registry/machinery.ts:1084+` immediate contractor hire: `combine_harvest` on a mature stand builds a synthetic `status:'complete'` order with `machineId:'CONTRACTOR'` and calls `applyCropWorkOrderCompletion` directly (`:~1100`); `till` calls `applyFieldOperationCompletion`; the result appends a completed work order and posts `contractor_expense`/`cash`. `spraying`/`plant`/`drill` immediate use is rejected by the `:846-865` guard, which returns an **unregistered** code.
- `contractor_booking` items are written to `state.scheduled` at `src/farmbench/tools/registry/machinery.ts:1021` and referenced only as a payable in `src/farmbench/engine/finance/obligations-night.ts:47`. A grep for `contractor_booking` finds no tick system that materialises it into a work order.
- `src/farmbench/engine/observe.ts:606` `pendingInputs` filters `kind === 'input_delivery'` only, so a booked contractor window is not a pending input; it can appear in the near-term deadline slice via `state.scheduled` (`:~795`).

## Observed (seed 1)

| Probe | Result |
|---|---|
| Real season, `plant_field`, 2 `endPhase` ticks | `WO-001` reached `status: complete`, `progressPct: 100`, and a `corn` stand appeared (`stage: emergence`) — owned-machine work orders settle normally. |
| Advance to day 172 (`stage: mature`), then immediate contractor `combine_harvest` | `OK`, `costCents: 14320`, `ratePerAcre: 358`, `effect: 'harvested'`; `cropStand` **REMOVED**; inventory grew from 4 to 5 lots with `id: L-WO-CONTRACTOR-HARVEST`, `productId: corn`, `grade: high moisture`; a completed `WO-002-C` with `machineId: 'CONTRACTOR'` was appended. Same handler as owned harvest. |
| Caveat on the harvested lot | That probe used only 10 seed units on 40 acres, so `yieldPotentialPerAcre`/`harvestedYieldPerAcre` were 0 and the lot quantity was 0 bu. Sellability of a properly seeded contractor harvest is **needs runtime confirmation**; the shipped reference season does produce and sell one corn lot. |
| Zero-machine farm, `combine_harvest` with no mature stand | `OK` but `effect: 'recorded'`, `machineId: null`, `fuelCents: 0`, `wearHours: 0` — no field settlement and no cost attribution. |
| Zero-machine farm, `till` | `OK`, `effect: 'tilled'`, but `machineId: null`, `fuelCents: 0`, `wearHours: 0`. |
| Farm with owned machines, `till` | `OK`, `fuelCents: 4800`, `wearHours: 8`, `machineId: 'utility_tractor_75'`; engine hours 3200→3208, condition 65→64.6. |
| `hire_contractor({service:'spraying'})` / `{service:'plant'}` | `HARNESS_ERROR` (unregistered `ENABLING_TOOL_REQUIRED`) — neither service can create or complete a work order through the public dispatcher. |
| Future booking window | `state.scheduled` payable only; no work order is created, so a booked harvest does not execute when its due day arrives unless the agent separately calls `hire_contractor` immediately. |

## Relevance to agent-readiness-v2

`agent-readiness-v2/custom-hire-operator-farmer/stage-4-delivery.md` **F8** ("contractor work posts no fuel/wear and consumes no machine hours") is now **partially fixed**: on a farm with a machine, fuel/wear are posted; on the zero-machine persona they remain zero. **F11** is nominally fixed but throws a harness fault (see `findings-and-fixes.md`). `agent-readiness-v2/README.md` cross-persona note that work orders bind or queue with state-derived capacity does not extend to contractor-created orders.

## Assessment

- **Guarded:** owned and contractor harvest/till settlement share `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion`; real costs post; completed orders are appended.
- **Unguarded:** future bookings never become work orders; plant/spray cannot settle; contractor work on a zero-machine farm consumes no fuel/wear; the harness error blocks clean rejection.
