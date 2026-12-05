# Stage 3 - Automation rules

## Scope

`set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`
and `activate_work_order`: threshold/amount bounds, power gates, stale-order
cancellation, proposed-order creation, qualified activation and actual irrigation
settlement.

## Trace

- **Rule creation.** `set_automation` (`tools/registry/operations.ts:373-509`)
  accepts the published rule kinds, bounds `triggerPct` to 0..100 and `amount` to
  0..24, validates field/herd existence, binds an optional asset id whose profile
  `ruleKind` must match, refuses a second enabled rule on the same asset, and
  upserts by rule id. The default id is `AUTO-${kind}` (`:392`).
- **Controller capital.** `irrigation_controller` is an automation asset with
  `powerKw: 2`, `minScale: 40` acres, `needsPivot: true`,
  `ruleKind: 'irrigation_timer'` (`engine/automation-profiles.ts:113-124`).
- **Night execution.** `runNightAutomations` (`engine/automation.ts:499-...)` runs
  the irrigation branch at `:521-688`: the bound controller asset runs only when
  `powerAvailable && automationLoadWithinBackup`; the moisture threshold is read
  from field water stress; stale proposed `irrigate_run` orders are cancelled with
  reason `automation_stale`; if power is unavailable the rule is skipped with an
  `IRRIGATION_POWER_UNAVAILABLE` notice; an existing pending order suppresses a
  duplicate; otherwise a proposed order is created with `effectData.mm = amount`,
  and it is auto-activated only when the run config enables auto-activation and a
  serviced controller and free qualified operator exist (`:634-687`).
- **Activation.** `activate_work_order` (`tools/registry/scheduler.ts:366-433`)
  re-validates a paused order through `autoResumeDecision`, then
  `activateOperationWorkOrder` binds a qualified machine and operator.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `set_automation ruleType=irrigation_timer` | operations entry, `M/A/E` | operations handler | upserts a standing rule | consumed by `runNightAutomations` | `automation.rules[]` | `get_automation_status` | none | `src/farmbench/tools/registry/operations.ts` (`:376`) | source-verified | Exposed pass; Effective partial |
| `buy_automation assetKind=irrigation_controller` | operations entry, `M/A/E` | `buyAutomationAsset` | installs controller, posts capital | consumed by Night | `automationAssets.assets[]` | status tools | equipment/cash; NAV residual | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | source-verified | Exposed pass; Reachable pass |
| Night irrigation rule | engine | `runNightAutomations` | creates/cancels orders, executes controller effect | Night (`scheduler/index.ts:2041`) | `workOrders[]`, notices, asset condition | `get_power_status.lastNightExecutions` | controller power costs via fuel | `src/farmbench/engine/automation.ts#runNightAutomations`; `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` | source-verified | Executed pass |
| `activate_work_order` | scheduler entry, `M/A/E` | scheduler handler | binds machine/operator, activates | none | `workOrders[]` | execution reason names the activation target | none | `src/farmbench/tools/registry/scheduler.ts` (`:369`) | source-verified | Exposed pass; Executed pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - the rule, controller and activation paths
  are live and the Night branch has a real caller.
- **Effective:** partial. The rule creates a real proposed order and can
  auto-activate; otherwise the execution reason names `activate_work_order` and the
  target id. One defect: because the default id is `AUTO-${kind}`, defining a second
  irrigation timer for another field without an explicit `ruleId` silently replaces
  the first rule (`operations.ts:392-399`, `:498-499`) - see PA39-M2.
- **Observable and recoverable:** pass - stale orders cancel with a reason, power
  failures publish a notice with an enabling tool, and `lastAutomationNight`
  records each execution.
- **Settled and durable:** pass - rules and assets are state-owned; asset wear is
  booked only when the asset did work (`automation.ts:192-226`).
- **Repeatable and economical:** not established.
