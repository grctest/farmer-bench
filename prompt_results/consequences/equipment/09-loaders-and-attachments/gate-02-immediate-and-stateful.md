# Gate 2 - Immediate and stateful

**Verdict: PASS for the reachable chains; PARTIAL for misuse.** Every accepted loader action writes persisted state on the first settlement. Refusals (`WRONG_ATTACHMENT`, `LOADER_OVERLOAD`, `FUEL_EMPTY`, `DUE_SERVICE`, `MACHINE_LAYED_UP`, `SALE_REQUIRES_LIEN_RELEASE`) correctly leave state unchanged, but the accepted misuse path charges nothing beyond ordinary wear, so "misuse accepted" is not a priced consequence.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | `configure_machine` (47.5, M/A/E), `start_work_order` (10), `activate_work_order` (12), `refuel` (73), `schedule_maintenance` (47), `repair_machine` (46), `repair_structure` (46.5), `repair_infrastructure_asset` (59.93), `buy_machine` (44), `sell_machine` (45) |
| Registration/availability predicate | Phase-gated registry entries; handler-side ownership/condition/delivery predicates; no loader-specific registration gate |
| Handler | `configureMachineToolEntry`; `createOperationWorkOrder`; `activateOperationWorkOrder`; `refuelToolEntry`; `machineryToolEntries`; `repairToolEntries`; `infrastructureToolEntries` |
| Engine mutation | `checkMachineConfigure` returns a verdict only; the configure handler writes `machinery.machines[index]` stamps and order switch hours. Construct completion calls `applyStructureConstruction` / (via repair tool) `applyInfrastructureConstruction`. Night calls `applyMachineWear`, fuel draw, `runScheduledMaintenance`, `applyMachineColdExposure`. |
| Scheduler/Night caller | `createSchedulerSystem`; `createMachinerySystem`; `runNightAutomations` |
| Persisted state | machine `attachmentId`, `configure.*`, `condition`, `engineHours`, `fuelTankL`, `resaleValueCents`, `outOfService`, `readyTick`; structure `condition`, `resaleValueCents`, `lastConstructWorkOrderId`, `constructReady`; infrastructure `conditionPct`, `lastConstructWorkOrderId`, `lastConstructMachineId`; ledger |
| Observation/alert | Configure response `attachChanged`/`switchHours`/`loaderMisuse`; `MACHINE_FIRE`/`MACHINE_STORM_DAMAGE` notices; pause alerts; `get_structure_status`/`get_infrastructure_status` |
| Recovery action | reconfigure, repair, service, refuel, inspect/repair asset |
| Buyer/disposal gate | Sale reads the same persisted condition/resale stamps |
| Ledger/NAV settlement | `postWorkOrderCosts` fuel/repairs; configure option price; service/repair/lay-up posts; NAV reads recorded resale and structure condition |
| Exact source symbol(s) | `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction` |
| Evidence class | source-verified |

## First persisted effect per trigger

| Trigger | First persisted mutation | Evidence |
|---|---|---|
| Buy loader/attachment | `machinery.machines[]` gains a record with condition, resale, `fuelTankL: 70` for every loader-kind row, equipment/cash ledger post | source-verified |
| Configure bucket on loader | `machine.attachmentId` and `machine.configure.attachmentId` stamped; 0.5 h switch charged to a bound order when one exists | source-verified |
| Construct structure complete | `structure.condition +10`, `resaleValueCents` raised from the stable basis, `lastConstructWorkOrderId`, `constructReady` | source-verified |
| Construct infrastructure complete + repair call | `asset.conditionPct +10`, `lastConstructWorkOrderId`, `lastConstructMachineId` | source-verified |
| Scheduler pass | `machine.condition` down by wear, `engineHours` up, `fuelTankL` down | source-verified |
| Night fire | `condition` down 15/25/35, `outOfService: true`, `readyTick`, `lastFireEventId`, once-keyed `losses`/cash post | source-verified |
| Winter cold | `condition` down, `resale`, `coldStartRiskPct`, `lastColdExposure*`, `coldExposureCount` | source-verified |
| Wrong attachment (`subTask` supplied) | None - `WRONG_ATTACHMENT` refusal | source-verified |
| Overload (`actualLoadT` supplied) | None - `LOADER_OVERLOAD` refusal | source-verified |

## Notes

- The configure handler accepts `misuseOverride: true`, and `checkMachineConfigure` returns `misuseHoursUpliftPct: 0.25`; the handler only echoes it in `data.loaderMisuse`. No order, wear or ledger field is raised by 25%, so the accepted misuse is immediate in the response but not stateful in the farm.
- `actualLoadT` is never stamped on an order by any public tool, so the overload refusal state is only reachable from a direct `configure_machine` call and never from a construct work order.
- The `conditionGain` caller argument on `repair_structure` is bounded (default 20, max 25) and priced proportionally; `start_work_order`'s caller `conditionGain` is ignored and echoed when it differs from the published 10.

## Positive/negative scenarios

- Positive: one completed construct order on the opening machine shed raises condition by exactly 10 and NAV by the resale uplift, observable through `get_structure_status`.
- Negative: `configure_machine` with `subTask: "grade"` on forks returns `WRONG_ATTACHMENT` and leaves `machinery.machines` byte-identical.
- Negative (bypass): the same forks configure without `subTask` succeeds and persists the stamp.
