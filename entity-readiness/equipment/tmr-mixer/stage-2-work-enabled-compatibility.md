# Stage 2 — Work enabled and compatibility (`construct`)

**Stage verdict: Not functional for the wagon.** `construct` is a real work-order operation and is reachable through the generic `start_work_order`, but there is no mixer-specific tool, no ration completion effect, and no code path that binds `tmr_mixer` to feed mixing. The advertised "construct-capable specialist asset" therefore has no operative work loop (TM-01, TM-07).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| `construct` is a work-order operation | Present in the closed `WORK_ORDER_OPERATIONS` union | `src/farmbench/engine/scheduler/work-orders.ts:32` | source-verified |
| Public action reaches it | `start_work_order` reads `operation` and calls `createOperationWorkOrder` | `src/farmbench/tools/registry/scheduler.ts:269-285` | source-verified |
| Schema admits `operation` / `fieldId` | Generated fallback keys include `operation`, `fieldId`, `machineId`, `operatorId`; dispatch validation is a broad open schema | `src/farmbench/tools/input-schema-fallbacks.json` (`start_work_order`), `src/farmbench/tools/registry.ts:221-240,411-427` | source-verified |
| No second/shadow `construct` tool | No tool named `construct`; registry name uniqueness asserted at load; only `mix_tmr` is the feed-mixing tool | `src/farmbench/tools/registry.ts:431-441,485-495`, `src/farmbench/tools/registry/inputs.ts:477-616` | source-verified |
| `checkMachineConfigure` treats a T1 specialist correctly | Activation calls it with bound power + attachment requirement/capabilities; returns `IMPLEMENT_INCOMPATIBLE` on hp/capability mismatch | `src/farmbench/tools/registry/work-order-activation.ts:852-869`, `src/farmbench/engine/machinery.ts:463-524` | source-verified |
| Operator qualification | `construct` requires `machine_operator` specialty; hired hands need rest/skill/authority; owner exempt from certs | `src/farmbench/engine/scheduler/index.ts:210-228,239-307` | source-verified |
| Capability gate | `machineCapabilityVerdict` checks *fleet-wide* capability, not per-machine (except spray/harvest) — a non-mixer can bind `construct` | `src/farmbench/engine/scheduler/machine-capability.ts:68-140` | source-verified (defect TM-07) |
| Completion has a ration effect | `applyCropWorkOrderCompletion` settles crop/tile effects; no `mix_tmr` / ration effect for `construct` | `src/farmbench/engine/scheduler/index.ts:1611-1691`, `src/farmbench/engine/crop-completion.ts` | source-verified (defect TM-01) |

## Full trace

- **Public tool / action + exact schema.** `start_work_order` (domain `scheduler`, action `start`, phase `M/A/E`, `src/farmbench/tools/registry/scheduler.ts:272-285`) takes `operation` (default `till`) and forwards to `createOperationWorkOrder`; `activate_work_order` (`scheduler.ts:291-353`) binds `machineId`/`operatorId`. The only ration tool is `mix_tmr` (domain `inputs`, action `mix_tmr`, phase `M/A/E`, `src/farmbench/tools/registry/inputs.ts:480-486`), which has no `machineId`, `operation`, `fieldId` or work-order argument.
- **Registration / availability predicate.** `start_work_order`, `activate_work_order` and `mix_tmr` each appear once. `mix_tmr` is in `LIVESTOCK_ONLY_TOOLS`, so it is hidden unless `hasDomain(state, 'livestock')` (`src/farmbench/tools/registry.ts:485-516`). No tool is a placeholder/shadow of `construct`.
- **Handler.** `createOperationWorkOrder` requires a real `fieldId`, validates the operation against the union, plans field hours/acres and creates a field work order (`src/farmbench/tools/registry-work-orders.ts:184-402`). `activate_work_order` calls `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts:852-883`). `mix_tmr` validates component lots directly from `state.inventory` (`src/farmbench/tools/registry/inputs.ts:486-614`).
- **Engine mutation.** An activated `construct` order binds a machine/operator; the scheduler progresses it and posts fuel/wear (`src/farmbench/engine/scheduler/index.ts:1538-1586`). `mix_tmr` mints a `tmr-ration` lot and debits component lots (`inputs.ts:576-605`) with **no machine mutation**.
- **Scheduler / Night caller.** `createMachinerySystem` rolls wear/breakdown for machines with an active order (`src/farmbench/engine/machinery-system.ts:159-260`); the completion loop settles crop/tile effects (`scheduler/index.ts:1611-1691`). Neither writes feed/ration state for `construct`.
- **Persisted state + invariants.** Active/reserved work orders must bind both a machine and an operator (`src/farmbench/engine/state/invariants.ts:460-467`); `boundMachineIds` uniqueness is asserted (`invariants.ts:842`).
- **Observation / alert.** Proposal orders surface with `enablingTool: activate_work_order`; `buildObservation` names `repair_machine`/`activate_work_order` for breakdown pauses (`src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts:1499`). No observation tells the agent that the mixer must be bound to produce ration.
- **Ledger / NAV settlement.** Work-order fuel/wear post through `postWorkOrderCosts` (`src/farmbench/engine/scheduler/index.ts:1212-1259`). `mix_tmr` posts **no ledger entry** and transfers only lot value (`inputs.ts:576-605`).
- **Exact symbols / evidence class.** All **source-verified**; a live dispatcher call reaching `construct` with a bought mixer is **not re-probed**.
