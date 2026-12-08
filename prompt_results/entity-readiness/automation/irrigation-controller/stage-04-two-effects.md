# Stage 4 - Effect on persisted state (two paths)

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Tuning effect | `applyAutomationEffect('irrigation_controller')` -> `autoIrrigationTuning`: `pivotUniformityPct = min(100, pct + AUTO_IRRIGATION_UNIFORMITY_GAIN)` (2) for tracked pivots (`src/farmbench/engine/automation-effects.ts:369-420`) | source-verified |
| No pivot | `AUTOMATION_NO_PIVOT` note, state unchanged | source-verified |
| Timer order | `createWorkOrder({operation:'irrigate_run', effectData:{kind:'irrigate_field', mm: amount ?? 6}})` (`automation.ts`) | source-verified |
| Activation | only when `autoActivateIrrigationEnabled(runConfig)` and a controller, power/backup and a free qualified operator exist; `reserveWorkOrder` + `activateWorkOrder` | source-verified |
| Field water | delivered when the `irrigate_run` work order completes through the irrigation operation, not at order creation | source-verified |

Enhancement pass: the Activation row is materially incomplete - `reserveWorkOrder(order, controller.id, operatorId)` (`automation.ts:654-660`) binds the automation asset, not a machine, and the scheduler pauses such an order (`scheduler/index.ts:927-964`). See NEW-01 in [findings-and-fixes.md](findings-and-fixes.md).

## Findings

### IR-F01 - The timer proposes but does not water by default (Medium)

`autoActivateIrrigationEnabled` returns true only when the run config flag is explicitly true (`src/farmbench/engine/run-config.ts:338-342`), and activation also needs a free qualified operator. With defaults, the controller creates a proposed order each time moisture falls below 40%, and the agent must activate it. The prompt treats this rule as the one that "can execute without a separate asset seam"; in practice the water is delivered by the work-order execution, and the controller's own effect is only pivot tuning.

- Fix: either default the flag on for runs with an irrigation controller (the order still requires power and an operator), or make the observation state explicitly "order proposed: call activate_work_order" with the order id (the execution log already does this).
- Positive regression: with a controller, power and an operator, a below-threshold Night produces an active irrigate order that applies mm to the field.
  Enhancement correction: this regression cannot pass as stated - an order activated with the controller as machine is paused before any mm is applied (NEW-01). Reword to: "an order whose machine is real and which applies mm on completion".
- Negative regression: above threshold produces no order; without an operator it stays proposed with the activation hint.
