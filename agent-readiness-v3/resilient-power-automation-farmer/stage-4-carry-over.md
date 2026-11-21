# Stage 4: Carry-over — automation preservation and resume decisions

## Intended behavior

`[[lat.md/scheduler#Carry-over and resume]]` says paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules: `autoResumeDecision` re-validates a paused order — a closed window cancels with a sunk-cost booking, an operator pause is never auto-resumed, and unmet gates hold the order until fresh conditions are observed. `[[lat.md/agent-readiness#Post-v2 remediation pass]]` records carry-over automation preservation as closed. `[[lat.md/tool-domains#Work-order tools]]` lists activate, pause, resume, cancel and terminate as public tools.

## What works now

- Rules and assets live in durable state (`state.automation.rules`, `extendedSystems.automationAssets`, `extendedSystems.power`) and survive day boundaries unchanged. A 365-day seed-1 probe still had the original `IRR-1` rule and both purchased assets at day 365; no year-boundary reset was found.
- `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:330-384`) is a real state machine with the 21-day cap, closed-window cancel, operator-pause hold, unmet-gate hold and operator-availability hold. It now has live callers: `get_work_order_resume` (`src/farmbench/tools/registry/scheduler.ts:898-917`), `resume_work_order` (`:1029-1047`) and the night `autoResumePlan` (`src/farmbench/engine/scheduler/index.ts:1089-1095`) — the post-v2 "no caller" gap is FIXED (RP-14).
- `set_resume_conditions` (`src/farmbench/tools/registry/scheduler.ts:924-980`) mutates the order's `resumeConditions`. Probe: attaching `{min_soil_temp:10, wind_below:8}` to a paused order returned exactly those gates in state.
- `get_work_order_resume` correctly reported `allowed:false, action:'hold', decisionCode:'WORK_ORDER_PAUSED'` for an operator pause, and `resume_work_order` refused with the same code rather than resuming it. Night carry-over also bumps overdue priority, auto-cancels stale/overdue orders, releases stale machines and nightly operator bindings (`src/farmbench/engine/scheduler/index.ts:1005-1084`).
- `autoResumePlan` records `plannedResumes`, idle paused hours and priority overrides into `extendedSystems.resumeTelemetry` for agent review.

## What is broken or missing now

- **RP-07 (Medium) — the night resume plan is telemetry-only.** `src/farmbench/engine/scheduler/index.ts:1089-1115` computes `autoResumePlan(workOrders, ...)` but only uses it to increment telemetry; the `workOrders` array is never updated from the decisions. Even a weather pause whose gates are met and whose operator is free stays paused until the agent calls `resume_work_order`. The docs' "re-validating before any automatic or agent resume" is only true for the agent half; the night half is an advisory count. The context also hard-codes `windowOpen:true` (`:1091`), so the closed-window cancellation branch is unreachable in the night path.
- **RP-06 (Medium) — generated provider schemas cannot express the resume arguments.** `TOOL_ARG_KEYS_BY_NAME` has no entry for `set_resume_conditions`, `resume_work_order` or `get_infrastructure_status` (`src/farmbench/tools/input-schema-fallbacks.ts:11-13`), so they fall back to `['action']` plus `COMMON_TOOL_ARG_KEYS` (`:24-145`). That shared set has `id`, `machineId`, `operatorId`, `orderId` but **not** `conditions`, `workOrderId`, `soilTempC`, `soilMoistureMm`, `windMps`, `rainNextTicks`. `exportToolSchemas` (`src/farmbench/tools/registry.ts:559-603`) publishes the closed generated schema, so a native tool-caller cannot send the gate object or observed conditions. The dispatcher itself is permissive (`src/farmbench/runner/tool-validation.ts:43-46` uses the open per-domain `validationInputSchema`), which is why the scripted probe with `conditions` succeeded — the gap is provider-visible, not handler-visible.
- **RP-08 (Medium)** also blocks the agent from staging a resumable weather pause, as described in stage 3.
- **One-shot automation interacts badly with carry-over.** Because the timer's first proposal is an undated `proposed` order (RP-01), it is neither paused nor overdue and never enters the carry-over state machine at all; there is nothing to resume.

## Exact fixes

1. In `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, apply each `autoResumeDecision`: for `action:'resume'`, bind a free compatible machine/operator and set the order active; for `action:'cancel'`, call `cancelWorkOrder` with `WEATHER_WINDOW_CLOSED` and post the sunk cost. Derive `windowOpen` from the order's crop window/weather instead of `true`. Keep operator pauses on `hold` by design.
2. Add the missing keys to `src/farmbench/tools/input-schema-fallbacks.ts`: a `TOOL_ARG_KEYS_BY_NAME` entry for `set_resume_conditions` including `conditions`, for `resume_work_order` including `workOrderId`, `soilTempC`, `soilMoistureMm`, `windMps`, `rainNextTicks`, and for `get_work_order_resume` including `workOrderId`/`windowOpen` (or extend `COMMON_TOOL_ARG_KEYS`).
3. Fix `pause_work_order` kind mapping and `needs_activation` argument naming per stage 3.
4. Add a `review_automation` read that lists standing rules, their last proposal day, active order ids and the next renewal decision, so the agent can detect a stuck one-shot timer without scanning raw notices.
