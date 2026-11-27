# Stage 3: Automation rules — resilient-power-automation-farmer

## Stage verdict

Partially functional (proposal/activation real; no auto-execution by design — source-verified)

## Scope

`set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`, `activate_work_order`: threshold/amount bounds, power gates, stale-order cancellation, proposed-order creation, qualified activation and irrigation settlement.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `set_automation` (`automation`/advanced group), `buy_automation`, `activate_work_order` (`scheduler`) — single registered entries | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `ruleType`, `fieldId`, `triggerPct`, `amount`, `orderId`, `machineId`, `operator`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/cash/id gates; `activate_work_order` checks operator qualification and phase | source-verified |
| Handler | `runNightAutomations` → `createWorkOrder` `irrigate_run` with `needs_activation` notice; `activateOperationWorkOrder` binds resources | source-verified |
| Engine mutation | `applyAutomationEffect` and crop-operations irrigate completion apply water once the order is active | source-verified |
| Scheduler / Night caller | `runNightAutomations` is called by `scheduler/index.ts#runScheduler` Night; `advancePowerNight` follows it | source-verified |
| Persisted state / invariants | Rules bounded by `assertAdvancedSystemsState`; proposed/queued/active order ids unique | source-verified |
| Observation / alert | `buildObservation` surfaces `needs_activation` notices naming `activate_work_order` and work-order readiness | source-verified |
| Ledger / NAV / scoring | Irrigation settlement posts electricity/water cost once; power cost posts separately at Night | source-verified |

## Positive path

A timer below threshold with a serviced controller and adequate power creates one proposed `irrigate_run` order with an activation notice; activation binds a qualified operator and the order settles water.

## Negative / guard path

A stale proposed order is canceled with `automation_stale`; `power_unavailable` emits a specific notice; a pending order prevents duplicate proposals.

## Exact source citations

- src/farmbench/engine/automation.ts#runNightAutomations
- src/farmbench/engine/automation-effects.ts#applyAutomationEffect
- src/farmbench/engine/scheduler/index.ts#runScheduler
- src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
