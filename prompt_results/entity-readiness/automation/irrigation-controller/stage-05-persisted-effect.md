# Stage 5 - Effect on persisted state

**Verdict: Partially functional. IC-H1 (High): auto-activation binds a non-machine and never delivers water.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Tuning branch dispatches | Pass | source-verified | `automation-effects.ts#applyAutomationEffect` (801-847) -> `autoIrrigationTuning` (818-819); `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` (412) |
| Tuning mutates persisted fields | Pass | source-verified | `pivotUniformityPct` raised toward 100 (435-455) |
| Tuning downstream read | Pass | source-verified | `water-rights.ts#pivotUniformityFactor` (907-926) used at settlement (1811); alert reads (`observe-alerts.ts:3389,3420`) |
| No-pivot rejection | Pass, with gap | source-verified | `AUTOMATION_NO_PIVOT` (424-434) has no `enablingTool` |
| Timer proposes a real order | Pass | source-verified | `createWorkOrder` with `irrigate_run`/`irrigate_field` (`automation.ts:630-670`) |
| Proposed order has an activation path | Pass | source-verified | reason names `activate_work_order` and the order id (671-682) |
| Completion applies field water | Pass | source-verified | `crop-completion.ts:1712-1714` -> `water-rights.ts#applyIrrigateCompletion` (1670+) after water-right/burst gates; zone commit adds `mm` to `zoneSoils[zoneId].waterMm` (`crop-zone-commit.ts:1475-1505`) |
| Auto-activation binds a real machine | **Fail** | source-verified | `reserveWorkOrder(order, controller.id, operatorId)` (`automation.ts:662-666`) uses the automation asset id; the scheduler looks the id up in `state.machinery.machines` and pauses the order when absent (`scheduler/index.ts:1001-1035`, pause at 1020-1035) |
| Auto-activation gate | Pass | source-verified | opt-in `runConfig.autoActivateIrrigationEnabled` (`automation.ts:652-656`; `run-config.ts:338-342`) |

## IC-H1 detail

With `autoActivateIrrigationEnabled`, `freeQualifiedIrrigationOperator` can return `W-owner`, so the order is reserved and activated with `machineId = AUTO-ASSET-<n>`. The same scheduler run is invoked with the post-automation state (`scheduler/index.ts:2452`), so the active order is processed immediately: `machineById.get('AUTO-ASSET-<n>')` is undefined and `pauseWorkOrder(order,'operator','assigned machine unavailable',...)` runs (1020-1035). `pauseWorkOrder` keeps `operatorId` for the operator kind (`scheduler/work-orders.ts:799-822`), so the owner stays bound to the paused order until the next Night's carry-over release (`scheduler/carry-over.ts#nightlyOperatorRelease`, 487-493). No water is ever applied on this path.

## Fix

`src/farmbench/engine/automation.ts` (652-682): bind a real irrigation machine (e.g. the pivot machine serving the field) instead of `controller.id`, or skip `activateWorkOrder` and leave the order proposed with the `activate_work_order` hint. If the controller is meant to be the machine, the scheduler must resolve automation ids as dispatchable irrigation units.

- Positive regression: with auto-activation enabled, the order is either active on a real pivot machine or proposed; the next Night completes it and `zoneSoils[zoneId].waterMm` rises by the requested mm.
- Negative regression: a field with no pivot machine is not auto-activated and the order stays proposed with the activation hint, without holding `W-owner`.

## Other stage-5 gaps

- **IC-L6 (Low):** `AUTOMATION_NO_PIVOT` has no enabling tool (424-434).
- **IC-L7 (Low):** `applied: true` for a merely proposed order (671-682) - set it from `activated !== undefined`.
- **IC-L8 (Low):** no execution row is recorded for the tuning asset itself, so tuning success is only visible through condition wear (`automation.ts:526-535`).
