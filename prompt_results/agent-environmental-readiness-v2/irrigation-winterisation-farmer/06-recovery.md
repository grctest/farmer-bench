# Stage 6 - Recovery

Question: does the system work again after repair, or stay broken for the season?

## What works

- **source-verified** `burstActive` (`src/farmbench/engine/water-rights.ts:1137-1145`) compares the
  absolute day to `burstUntilDay`, so the lock expires after `BURST_REPAIR_WINDOW_DAYS` (21) even
  without a repair.
- **source-verified** the lock is enforced twice through the same gate: at order time in
  `checkIrrigationFeasibility` (`water-rights.ts:731-746`) and at settlement in
  `applyIrrigateCompletion` (`water-rights.ts:1745-1759`), both returning
  `PIPE_BURST_IRRIGATION_CODE` with `enablingTool: 'repair_burst_pipe'`.
- **source-verified** `repair_burst_pipe` clears `burstUntilDay` and `burstCostPosted` through
  `clearBurstFromField` (`water-rights.ts:1153-1160`), restoring irrigation immediately.
- **Correction to the previous report:** an expired, unrepaired field *was* charged. The Night
  settlement posts the 65,000c when the burst is stamped, before any repair; `repair_burst_pipe`
  only avoids a second charge. The old stage text "the expired one was never charged the
  repair" was wrong.

## Gaps

- **W2 (Medium, new):** the burst spill containment path is unreachable. `clearBurstWithSpillContainment`
  (`src/farmbench/engine/water-operations.ts:964-1078`) and its only caller
  `applyBurstSpillContainmentIfEnabled` (`1080-1089`) have no caller in the tool registry or in the
  Night path; `repair_burst_pipe` clears the stamp directly. As a result
  `burstSpillContainmentView` (`926-957`), exposed by `waterSystemStatus` (`269-316`), can never
  report a container, the 8,000c cleanup never posts, the spill record never exists and the
  soil-water credit is never applied. `lat.md/land-water.md:130` describes the opt-in caller as if
  it were reachable. (Previous audits of the irrigation equipment also recorded this as
  FB-11-04.)
- **F4 (Low, partially resolved):** no `BURST_CLEARED` notice is emitted on repair or expiry, and
  `get_field_status`'s `fieldWaterBudget` has no burst fields, so the only way to see the lock
  lifted is `get_water_status`/`get_winterisation_status` or a successful irrigation attempt.

## Fix

- Expose the containment path: add a `manage_water_ops` action (for example `contain_spill`) that
  calls `applyBurstSpillContainmentIfEnabled(state, fieldId, true)`, or let `repair_burst_pipe`
  perform containment when the waste system is enabled. Publish the resulting
  `burstSpillContainmentView` in the repair result.
- Emit a once-keyed `BURST_CLEARED` notice when a repair clears the stamp or when the window
  expires, and add `burstActive`/`burstUntilDay` to `FieldWaterBudgetView`.
