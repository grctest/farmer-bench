# Stage 3: Automation rules — resilient-power automation farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Irrigation timers, controller purchases, activation, threshold/amount bounds, power gates, stale-order cancellation and real irrigation settlement.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `set_automation` / `buy_automation` / `activate_work_order` in scheduler/operations groups | source-verified |
| Provider schema / fallback | `ruleType`, `threshold`, `amount`, `assetKind`, `orderId` registered | source-verified |
| Dispatcher validation | Threshold/amount bounds enforced in the engine before persisting a rule | source-verified |
| Handler | `engine/automation.ts` rule builder; `engine/automation-effects.ts#applyAutomationEffect` | source-verified |
| Engine mutation | Night pass creates proposed orders; `runNightAutomations` (`automation.ts:374`) called at `scheduler/index.ts:1858` | source-verified |
| Scheduler / Night caller | Activation binds resources via `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Persisted state / invariants | Standing rules and assets persist on extended systems; unique rule/asset ids | source-verified |
| Observation / alert | `get_automation_status` exposes proposed vs active orders and prerequisites | source-verified |
| Ledger / NAV / scoring | Irrigation completion consumes water and updates soil through the crop work-order path | source-verified |

## Positive path

A powered irrigation controller with a valid timer proposes a bounded order each eligible night; activation binds a qualified resource and the completion settles real soil water.

## Negative / guard path

Without `powerAvailable`, the night pass does not propose/execute the irrigation effect; a stale proposed order is cancelled through the carry-over path with a priced sunk cost.

## Exact source citations

- `src/farmbench/engine/automation.ts#runNightAutomations`
- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`
- `src/farmbench/engine/scheduler/index.ts:1858`
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; proposed-versus-active ordering has live callers.
