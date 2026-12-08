# Stage 3 - Night execution and the advisory trap

**Verdict: Partially functional** (source-verified; not runtime-probed). Enhancement pass: original verdict was Fully functional; the timer branch does execute, but the opt-in auto-activation binds the automation asset as the work-order machine, so that path cannot deliver water (NEW-01).

| Gate | Evidence | Class |
|---|---|---|
| Execution | `runNightAutomations` runs the timer branch when the field exists and moisture is below threshold (`src/farmbench/engine/automation.ts`) | source-verified |
| Above threshold | `{applied:false, reason:'above_threshold'}`, no order created | source-verified |
| No asset | the timer branch is the special case that can create the order without an asset; activation still needs a controller and operator | source-verified |
| Advisory trap | tuning-only rule with no pivot reports `AUTOMATION_NO_PIVOT`; a rule with no field reports `field_missing` | source-verified |
| Already scheduled | `already_scheduled` prevents duplicate open orders | source-verified |
| Auto-activation binding | `reserveWorkOrder(order, controller.id, operatorId)` (`automation.ts:654-660`) binds an `AUTO-ASSET-<n>` id as `machineId`; the scheduler pauses it as `assigned machine unavailable` (`scheduler/index.ts:927-964`); `resumeWorkOrder` keeps the binding (`scheduler/work-orders.ts:806-831`) | source-verified |

## Findings

None new. The timer is not advisory-only: it creates a real work order with an mm effect. Enhancement: NEW-01 (see [findings-and-fixes.md](findings-and-fixes.md)) shows the automatic activation path produces a stuck order rather than delivered water.
