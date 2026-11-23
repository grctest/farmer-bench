# Stage 4 — Auto resume

## Question

Does `autoResumeDecision` actually govern automatic resumption, and are its cancel/hold branches enforced?

## Intended contract (docs)

`carry-over.ts:323-384` documents a four-way re-validation: past the paused cap or a closed window cancels with a sunk-cost booking; an operator pause is never auto-resumed; unmet gates or no operator hold; otherwise resume. `autoResumePlan:386-395` applies the decision in priority order. `lat.md/scheduler.md#Carry-over and resume:41` calls this "the re-validation state machine". `lat.md/agent-readiness.md:15,83` claims the helper "has no caller" / "is never called by the night scheduler" — that claim is now stale (see stage 7).

## What works

- `autoResumeDecision` is genuinely live, contrary to the older doc claim. Live-caller chain: `tools/registry/scheduler.ts:898` (`get_work_order_resume`) and `:1029` (`resume_work_order`); `engine/scheduler/carry-over.ts:393` (`autoResumePlan`) ← `engine/scheduler/index.ts:1098` (night pass). It is also re-exported by `public/engine.ts:309` and `public/engine-operations.ts:152` and listed in `api-manifest.json:272`.
- Its hold branch is enforced for operator pauses: probe `probe-07-loop.ts` `scenario1` → `get_work_order_resume` and `resume_work_order` both return `WORK_ORDER_PAUSED` with the documented reason.
- Its gate-hold branch works when observations are supplied (stage 3 `scenario2b`).
- Weather-paused orders really do auto-resume: probe `probe-07-bounds.ts` `autoResumeBypass` shows `resumeCount:1` after one phase advance, proving the automatic resume effect is not a stub.

## What is broken or missing for an AI agent

- **The live auto-resume path does not use the state machine.** `runScheduler` calls `resumeWeatherPausedOrders` at `engine/scheduler/index.ts:286-291`; that function (`:740-915`) re-activates `paused_weather`/`paused_zone_blocked` orders on field trafficability, machine availability, and free qualified operator alone (`:795-846`). It never calls `autoResumeDecision` or `resumeConditionsMet`, never checks `windowOpen`/`dueDay`, and never checks the 21-day caps. Probe: an order with `{min_soil_temp:99, wind_below:0}` is resumed in one phase (`resumeCount:1`).
- **The night pass's decision is telemetry-only.** `engine/scheduler/index.ts:1098-1104` computes `autoResumePlan(...)` but only counts `decision.action === 'resume'` into `plannedResumes`; no work order is mutated from that plan. `plannedResumes` is written to `resumeTelemetry` (`:1105-1124`) and surfaced by `get_action_capacity` — the agent is told a resume was planned when nothing happened. Probe `probe-07-telemetry-only.ts`: `get_work_order_resume` → `cancel/WEATHER_WINDOW_CLOSED`, but after night `plannedResumes:1` and status still `paused_weather`.
- **The night context hardcodes `windowOpen:true`** (`index.ts:1100`). The closed-window cancel branch of `autoResumeDecision` (`:351-358`) is therefore unreachable at night. The same order's read tool computes `windowOpen: order.dueDay === null || state.clock.day <= order.dueDay` (`tools/registry/scheduler.ts:900`) and reports a cancel — two policy implementations disagree on the same state.
- **The cancel action is not executed anywhere.** `autoResumeDecision` returns `{action:'cancel', code:'WEATHER_WINDOW_CLOSED', sunkCostCents}` (`:343-358`), but `resume_work_order` only returns it as a rejection payload (`scheduler.ts:1035-1047`) and the night pass ignores it. A spot-check probe shows the order stays `paused_weather` and `ledger.entries.length === 0` after a `WEATHER_WINDOW_CLOSED` result; `sunkCostCents` appears only in tool response data (`scheduler.ts:913-914,1043-1045`) and in no ledger posting anywhere in `src/`.
- **The repaired-machine recovery path is a second, separate decider.** `resumeWeatherPausedOrders:848-912` resumes `paused_operator` orders with reason `machine breakdown` on machine serviceability, without `autoResumeDecision`. This matches `lat.md/scheduler.md#Carry-over and resume:67-68` ("repairing a machine auto-resumes paused orders") but contradicts `carry-over.ts:359-365` ("operator pauses are never resumed automatically") — the agent sees two contradictory rules.

## Fix

1. Make `autoResumeDecision` the single choke point for every automatic resume: call it from `resumeWeatherPausedOrders` (both the weather and repaired-machine loops) with a derived `ResumeDecisionContext` (`windowOpen` from `dueDay` and the agronomic window, `observed` from field/weather truth, `operatorAvailable` from the dispatcher's available-operator set).
2. At night, apply the decision rather than counting it: execute `action==='resume'` via `resumeWorkOrder`, execute `action==='cancel'` via `cancelWorkOrder` plus the sunk-cost ledger posting, and leave holds untouched with a reason notice. Remove `windowOpen:true` (`index.ts:1100`) and derive the real window.
3. Update `lat.md/agent-readiness.md:15,83` to stop claiming `autoResumeDecision` has no caller, and reconcile the operator-pause rule in `carry-over.ts:359-365` with the repaired-machine exception before publishing either as a guarantee.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts:323-395`; `src/farmbench/engine/scheduler/index.ts:286-291,740-915,1098-1124`; `src/farmbench/tools/registry/scheduler.ts:898-917,1029-1047`; `src/farmbench/public/engine.ts:309`; `lat.md/scheduler.md#Carry-over and resume:41,67-68`; `lat.md/agent-readiness.md:15,83`; probes `probe-07-bounds.ts` (`autoResumeBypass`, `windowClosed`), `probe-07-telemetry-only.ts`, and the inline `WEATHER_WINDOW_CLOSED` spot check.
