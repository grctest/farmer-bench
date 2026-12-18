# Stage 7 — Resume probe

Question: repair the machine and reactivate; does a still-in-TTL order resume as documented?

## What works (source-verified)

- `src/farmbench/tools/registry/machinery-repair.ts` (`:300-386`) captures the paused
  operator-held order ids via `engine/machinery.ts#pausedWorkOrderIdsForMachine` and stores them
  as `repairResumeWorkOrderIds` on the machine; each repair rewrites the list (`:384-386`).
- `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (`:1049-1114`, called from
  `createMachinerySystem` at `:269`) clears `outOfService` when `readyTick` elapses and resumes
  only those recorded ids, only while `paused_operator`, with both bindings present, an
  available operator (`operatorCanResumeRepair`, `:1030-1043`) and a trafficable field.
- `src/farmbench/tools/registry/scheduler.ts#resume_work_order` (`:1312-1475`) is the agent's
  explicit resume: it refuses a non-paused order (`:1338`), refuses caller-supplied observed
  conditions (`:1345`), re-checks operator qualification (`:1368-1387`), runs
  `autoResumeDecision` (`:1388`), requires a serviceable capable machine (`:1430-1451`), then
  calls `resumeWorkOrder` and records telemetry (`:1452-1473`).
- `activate_work_order` (`:388-450`) wraps `activateOperationWorkOrder` with the same
  `autoResumeDecision` for paused orders (`:403-441`), so the documented "repair then
  activate" path is bounded at the tool boundary.
- Stale machine handling is live: `releaseStaleMachine` (`carry-over.ts#405-417`) and
  `reassignStaleMachine` (`:423-442`) are called by `resumeWeatherPausedOrders`
  (`scheduler/index.ts#1731-1764`), so a 5-day-stale pause can be rebound before resuming.

## What is broken (F2 in `findings-and-fixes.md`)

Two *non-tool* resume paths call `resumeWorkOrder` directly and never run
`autoResumeDecision`:

- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  (`:1064-1067`) resumes `paused_weather`/`paused_operator` orders straight to `active`.
  Live callers include `registry-work-orders.ts#maybeActivateCropWorkOrder` (`:2718`),
  `registry-work-order-zones.ts` (`:390`, `:457`, `:479`), `registry/scheduler.ts` (`:877`),
  `registry/logistics.ts` (`:743`, `:1186`). The agent-facing `activate_work_order` tool wraps
  it with the decision, but any other caller that reaches the helper with a paused order
  bypasses TTL, window, gate and operator re-validation. Note it also omits
  `paused_zone_blocked` from the resume branch.
- `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (`:1097`) resumes via
  `resumeWorkOrder` with only operator/trafficability checks — no `resumeWindowOpen`,
  `resumeConditionsMet`, work-window gate, or `operatorQualifiedForOperation`. Because
  `nightlyOperatorRelease` (`carry-over.ts#473-479`) clears operators on every Night before
  `machinery` runs (tick order: scheduler slot 3, machinery slot 8 in
  `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `:26-43`), this path mainly fires for a repair that
  becomes ready before the first Night of the pause; it is still a real generic bypass.

## Fix

- In `activateOperationWorkOrder`, call `autoResumeDecision` for any paused status (including
  `paused_zone_blocked`) before `resumeWorkOrder`, or make the helper refuse paused orders and
  leave resume solely to the guarded tools.
- In `completeReadyRepairs`, either call `autoResumeDecision` with engine-derived context or
  delegate to `scheduler/index.ts#applyResumeDecisionPlan`.

## Evidence

Static file/symbol with live-caller chains above. No fixed-seed dispatcher probe was run
(operator constraint); runtime behavior was not re-probed.
