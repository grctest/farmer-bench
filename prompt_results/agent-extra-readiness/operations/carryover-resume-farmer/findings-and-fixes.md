# Findings and fixes — bounded resume/cancel rules

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe values are summarized in [README.md](README.md) and the eight stage docs. No source, test, or `lat.md/` file was modified by this audit.

---

## F1 — Critical: resume conditions are advisory at every resume entry point

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#resume_work_order:1028-1034` builds `observed` with `observedFromArgs(input)` (`:1091-1100`) and passes it to `autoResumeDecision` only when all four numbers are finite; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:366-375` checks `resumeConditionsMet` only when `context.observed !== undefined`. `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:104` re-activates a paused order without any decision call.

**Live-caller chain:** `buildObservation` weather-pause alert (`engine/observe.ts:1640-1641`) → `activate_work_order` (`tools/registry/scheduler.ts:263-278`) → `activateOperationWorkOrder` → `resumeWorkOrder`. Separately, dispatcher `invokeTool` → `tools/registry/scheduler.ts:986-1080` (`resume_work_order`).

**`--seed 1` probe:** `probe-07-loop.ts` — with `resumeConditions:{min_soil_temp:99}`: `scenario2.resumeNoObserved` → `ok:true`, `status:'active'`; `scenario2b` with `soilTempC:0` → `FIELD_NOT_TRAFFICABLE`; `scenario3` with real field temp 10 °C but caller-claimed `soilTempC:99` against `min_soil_temp:20` → `ok:true`/`active`. Inline probe: `activate_work_order` on a paused order with `min_soil_temp:99` → `ok:true`/`active`.

**Impact:** "every resume is re-validated against ... `resume_conditions`" (`carry-over.ts:1-11`, `lat.md/scheduler.md#Carry-over and resume`) is false. An agent that omits arguments or supplies optimistic numbers executes a stale instruction; the observation even recommends the bypass tool.

**Fix:** (1) replace `observedFromArgs` in `resume_work_order` with engine-derived soil/weather state (reuse `resumeForecastForOrder`, `scheduler.ts:102-141`) and make the observed context mandatory; (2) detect paused status in `activateOperationWorkOrder:104` and delegate to the same decision path; (3) reject caller-supplied observations outside `dry_run`; (4) add a regression test that a gated order cannot become `active` by omitting all four observed arguments.

---

## F2 — Critical: the live auto-resume path never calls the resume decision; the night plan is advisory

**File/symbol:** `src/farmbench/engine/scheduler/index.ts#resumeWeatherPausedOrders:740-915` (called at `:286-291`) re-activates weather/zone-blocked orders on trafficability/machine/operator checks only (`:795-846`) and has a second repaired-machine decider (`:848-912`). `index.ts:1098-1104` calls `autoResumePlan` but only counts `plannedResumes`; `windowOpen:true` is hardcoded at `:1100`, making the closed-window cancel branch of `autoResumeDecision:351-358` unreachable at night.

**Live-caller chain:** `runTick` (`engine/tick.ts:92`) → `createSchedulerSystem.run` (`index.ts:981-986`) → `runScheduler` (`:245`, `:286`) → `resumeWeatherPausedOrders`. Night decision chain: same `run` → `:1098` → `carry-over.ts#autoResumePlan:387-395` → `#autoResumeDecision:330-384` → telemetry at `:1105-1124`.

**`--seed 1` probe:** `probe-07-bounds.ts` `autoResumeBypass` — order with `{min_soil_temp:99, wind_below:0}` resumes in one phase (`resumeCount:1`); `probe-07-telemetry-only.ts` — `get_work_order_resume` returns `cancel/WEATHER_WINDOW_CLOSED`, yet after night `plannedResumes:1` and the status is still `paused_weather`.

**Impact:** the documented re-validation state machine has no effect on automatic resumption. Its cancel branch never reaches state, and telemetry reports resumes that were only *eligible*, not applied.

**Fix:** (1) call `autoResumeDecision` from both loops in `resumeWeatherPausedOrders` with a derived `ResumeDecisionContext`; (2) derive `windowOpen` (replace `:1100`) and apply the plan at night — `resume` via `resumeWorkOrder`, `cancel` via `cancelWorkOrder` + booked cost, holds left untouched with a reason notice; (3) rename `plannedResumes` to `eligibleResumes` until it is applied.

---

## F3 — High: the decision's `cancel` action is non-mutating and books no sunk cost

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:343-358` returns `{action:'cancel', code:'WEATHER_WINDOW_CLOSED', sunkCostCents}`; `tools/registry/scheduler.ts#resume_work_order:1035-1047` only returns it as a rejection payload. A `src/`-wide search finds `sunkCostCents` solely in `carry-over.ts` construction and tool response echoes (`scheduler.ts:913-914,1043-1045`) — never in a `postLedgerEntry` call.

**Live-caller chain:** dispatcher → `resume_work_order:1029` → `autoResumeDecision:351-358`; night `autoResumePlan:393` → decision value discarded after the `:1105-1107` count.

**`--seed 1` probe:** inline probe — `resume_work_order` with a past due day returns `{ok:false, code:'WEATHER_WINDOW_CLOSED', data.action:'cancel', data.sunkCostCents:0}`, final order status remains `paused_weather`, and `state.ledger.entries.length === 0`.

**Impact:** `lat.md/scheduler.md#Carry-over and resume:41` promises "a closed window cancels with a sunk-cost booking"; neither half happens through the documented decision.

**Fix:** execute the `cancel` action in `resume_work_order` via `cancelWorkOrder` and post `sunkCostCents` through `postLedgerEntry` with a deterministic notice id; do the same when applying the night plan (F2); add a test asserting the ledger and terminal status after a closed-window decision.

---

## F4 — High: `pause_work_order` cannot create a weather pause, so the documented weather-resume loop is unreachable from tools

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#pause_work_order:283-324` always calls `pauseWorkOrder(order, 'operator', reason, ...)` at `:313-319`, ignoring the supplied `reason` for the pause kind. Engine weather pauses only arise from `engine/scheduler/index.ts:389-398` (field not trafficable). `carry-over.ts#autoResumeDecision:359-365` never auto-resumes `paused_operator`.

**Live-caller chain:** dispatcher → `pause_work_order` → `work-orders.ts#pauseWorkOrder:527-550` → status `paused_operator`; read path `tools/registry/scheduler.ts:898-902` → `autoResumeDecision` → `WORK_ORDER_PAUSED`.

**`--seed 1` probe:** `probe-07-loop.ts` `scenario1.pause` — `pause_work_order({id:'WO-001', reason:'weather'})` → `status:'paused_operator'`, `pausedReason:'weather'`; `getResume` → `hold/WORK_ORDER_PAUSED "operator pauses are never resumed automatically"`.

**Impact:** an agent following the operations persona ("pauses orders, sets resume conditions, and lets days pass to see when they auto-resume") can never enter the only pause class that auto-resumes; its orders are permanently operator-held unless it calls a bypass tool (F1).

**Fix:** add a validated `kind` (`weather|operator|zone_blocked`) argument to `pause_work_order` and pass it to `pauseWorkOrder`; keep `'operator'` as the default for backward compatibility; expose the kind in `inputSchema` and in `WorkOrderObservation`; add a seed-1 test that a tool-created weather pause is eligible for auto-resume.

---

## F5 — High: the machine-hold bound is released on time but ignored by resume paths

**File/symbol:** `carry-over.ts#isStale:164-169`, `#releaseStaleMachine:177-183`, `#reassignStaleMachine:193-206` versus `tools/registry/scheduler.ts#resume_work_order:1019-1061` (accepts any `machineId` string) and `engine/scheduler/index.ts:775-790` (stale rebind filtered only by condition/outOfService/free, not capability). Night release caller: `index.ts:1047` ← `createSchedulerSystem.run:981-986`.

**Live-caller chain:** `endPhase` → `runTick` → `run` → `releaseStaleMachine` (`index.ts:1047`); bypass chain: dispatcher → `resume_work_order:1049-1061` → `work-orders.ts#resumeWorkOrder:553-578`; auto-resume chain: `runScheduler:286` → `resumeWeatherPausedOrders:766-846`.

**`--seed 1` probe:** `probe-07-machine-hold.ts` — `boundary`: day 5 not stale, day 6 stale → `machineId:null, stale:true`; `nightRelease`: a 6-day paused order becomes `machineId:null, stale:true` at the night tick; `resumeArbitraryMachine`: `resume_work_order({machineId:'M-DOES-NOT-EXIST'})` → `ok:true`, final `status:'active'`, `machineId:'M-DOES-NOT-EXIST'`.

**Impact:** the 5-day hold is observable but not a resume constraint; a stale order can be re-activated onto a nonexistent or incapable machine, producing work the scheduler cannot progress.

**Fix:** in `resume_work_order`, run stale orders through `releaseStaleMachine`/`reassignStaleMachine` before activation and validate `machineId` with the booking gate (owned, delivered, serviceable, capable of `order.operation`); add the capability filter to `reassignStaleMachine` and `index.ts:775-783`; publish `stale` in `WorkOrderObservation`.

---

## F6 — Medium: orientation hides pause age, resume conditions, and staleness; the alert recommends a bypass

**File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation:383-404` omits `pausedDay`, `resumeConditions`, `stale`, `overdueBumps`; the projection at `:1583-1605` copies only those 13 fields. The weather alert at `:1640-1641` names `activate_work_order`. `input-schema-fallbacks.ts#fallbackArgKeysFor:376-383` gives `resume_work_order`/`set_resume_conditions` a generic 326-key schema instead of a per-tool entry.

**Live-caller chain:** `buildObservation` (`observe.ts:667`) ← `get_observation` (`tools/registry/observe.ts`) ← dispatcher; `TOOL_REGISTRY` assembly consumes `fallbackArgKeysFor` (`registry.ts:238-243,372-405`).

**`--seed 1` probe:** `probe-07-explore.ts` — `obsWorkOrderKeys` has neither `pausedDay` nor `resumeConditions`; spot-check — the alert text is *"check conditions and call activate_work_order to resume"*, and `activate_work_order` bypasses the decision (F1).

**Impact:** the agent cannot tell how old a pause is, what gates it carries, or whether its machine was released — the three facts needed to apply the bounded rules. The one hint it receives points at the bypass.

**Fix:** add the four fields to `WorkOrderObservation` and its projection; change the weather alert to name `get_work_order_resume`/`resume_work_order` with engine-derived conditions; add hand-written closed schemas for the two tools in `tools/registry/scheduler.ts` and per-tool keys in `TOOL_ARG_KEYS_BY_NAME`.

---

## F7 — Medium: stale-pause auto-cancel is silent and the reason is filtered from observation

**File/symbol:** `src/farmbench/engine/scheduler/index.ts:1029-1035` cancels a 21-day paused order with `stale_paused_order` but constructs no notice, unlike the overdue branch at `:1061-1068`. `observe.ts:1583-1585` filters terminal orders, so the cancelled record is absent from the agent's view.

**Live-caller chain:** `createSchedulerSystem.run` → night carry-over block `:1014-1093` → `cancelWorkOrder` (`work-orders.ts:580-593`).

**`--seed 1` probe:** `probe-07-paused-cancel.ts` `stalePausedCancel` — order with `pausedDay:-20` → `cancelled / stale_paused_order` at the night tick; the captured notice list contains lifecycle notices but no stale/cancel notice. Contrast `probe-07-bounds.ts` `overdueCancel`, which emits `OVERDUE_ORDER`.

**Impact:** an order disappears from the briefing with no explanation, so the agent cannot learn or audit the 21-day paused cap.

**Fix:** emit a `STALE_PAUSED_ORDER` notice at `index.ts:1035` with order id, day, pause age, and reason; keep a bounded terminal-order ledger accessible via `get_work_orders` so terminal reasons remain inspectable.

---

## F8 — Medium: three published resume-policy helpers have no live production caller, and one contradicts the real decision

**File/symbol:** `engine/operational-rule-helpers.ts#autoResumeAllowed:13-18` and `#workOrderResumePriority:8-10`; `engine/commercial-helpers.ts#canResumePausedOrder:81-109` (builds a gateless probe order and fixed observations, so it echoes `windowOpen`). All three are re-exported by `src/farmbench/public/engine.ts:308,352,913` and listed in `api-manifest.json:271,311,988`. The real ordering helper is `carry-over.ts#sortPausedOrdersForResume:235-239`, live at `scheduler.ts:415`.

**Live-caller chain:** `get_work_order_resume` legacy branch (`scheduler.ts:889-896`) → `autoResumeAllowed` — this branch runs only when no `workOrderId` is supplied; `workOrderResumePriority` and `canResumePausedOrder` have no callers in `src/` (only tests/public barrels).

**`--seed 1` probe:** `probe-07-paused-cancel.ts` `legacyResumeRead` — weather+`windowOpen:true` → `{allowed:true}` with no date/cap/gate checks; `probe-07-loop.ts` `helpers` — `canResumePausedOrder(true)=true`, `canResumePausedOrder(false)=false`, `workOrderResumePriority([1,3,2])=3`.

**Impact:** an agent that discovers these helpers through the public barrel can form a policy (`allowed:true`, "max priority wins") that the production dispatcher does not follow.

**Fix:** delete the three helpers and their barrel/manifest exports, or wire them to the real decision (replace `autoResumeAllowed` at `scheduler.ts:890` with a derived `autoResumeDecision` result and mark any remaining legacy response `advisory:true`). Add an unused-export gate entry or test that a documented helper has a production caller.

---

## F9 — Low: documentation asserts the wrong caller state and contradictory operator-pause rules

**File/symbol:** `lat.md/agent-readiness.md:15` ("`autoResumeDecision` has no caller") and `:83` ("never called by the night scheduler and its resume gates have no tool") contradict the live callers at `tools/registry/scheduler.ts:898,1029` and `engine/scheduler/index.ts:1098`. `carry-over.ts:359-365` says operator pauses are never auto-resumed, while `index.ts:848-912` resumes machine-breakdown operator pauses, matching `lat.md/scheduler.md#Carry-over and resume:67-68`.

**Live-caller chain:** grep over `src/` (this audit, section 4) found `autoResumeDecision` exported in `public/engine.ts:309`, `public/engine-operations.ts:152`, `api-manifest.json:272`, and called at the three sites above.

**Impact:** an agent or future auditor relying on `lat.md/agent-readiness.md` will misclassify a live helper as dead and may design around the wrong operator-pause rule.

**Fix:** update `lat.md/agent-readiness.md:15,83` to the current implemented state; state the repaired-machine exception explicitly in `carry-over.ts:359-365` and `lat.md/scheduler.md#Carry-over and resume`; keep `lat.md/` as a snapshot rather than a changelog.

---

## F10 — Low: `predictedClearTick` and bump budgets are advisory read-outs, not decision inputs

**File/symbol:** `tools/registry/scheduler.ts#resumeForecastForOrder:102-141` builds a synthetic 7-day forecast from fixed field soil temperature plus cumulative rain; `get_action_capacity` publishes `predictedClearTick` and `resumeTelemetry` at `:190-204,230-231`. Neither is consumed by `autoResumeDecision`, `resumeConditionsMet`, or the night pass. `overdueBumps`/remaining bump budget are written at `index.ts:1070-1077` but omitted from `WorkOrderObservation` (`observe.ts:383-404`).

**Live-caller chain:** `get_action_capacity` ← dispatcher; `predictedClearTick` ← `carry-over.ts:247-262` ← `scheduler.ts:196-203` (read-only). No mutation path reads either value.

**`--seed 1` probe:** `probe-07-explore.ts` confirms `predictedClearTick` is present only in the capacity read-out; `probe-07-telemetry-only.ts` shows `plannedResumes` coexisting with a still-paused order (F2); night probe shows a 22-day order cancelled after 0 recorded bumps (`probe-07-bounds.ts` `overdueCancel.priority:0, overdueBumps:0`).

**Impact:** the agent is given a "predicted clear tick" and telemetry that look decision-grade but cannot change any resume or cancel outcome; the bump budget it is told to respect is not visible where it plans work.

**Fix:** either feed `predictedClearTick` into the night resume context as `observed`/`windowOpen` evidence, or label it `advisory:true` in the tool response and `lat.md/scheduler.md#Carry-over and resume`; publish `overdueBumps` and `cancelDueDay` in `WorkOrderObservation`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Resume conditions bypassable via `activate_work_order`, arg-less `resume_work_order`, and caller-fabricated observations |
| F2 | Critical | Live auto-resume skips `autoResumeDecision`; night `autoResumePlan` is telemetry-only with `windowOpen:true` |
| F3 | High | `WEATHER_WINDOW_CLOSED` cancel is non-mutating; `sunkCostCents` never posted to the ledger |
| F4 | High | `pause_work_order` always creates `paused_operator`; agent cannot enter the auto-resumable weather pause |
| F5 | High | 5-day machine hold released on time but resume tools accept nonexistent machines; rebind ignores capability |
| F6 | Medium | Observation hides `pausedDay`/`resumeConditions`/`stale`; alert recommends the bypass tool |
| F7 | Medium | 21-day stale-pause cancel emits no notice and the terminal order is filtered from observation |
| F8 | Medium | `autoResumeAllowed`, `workOrderResumePriority`, `canResumePausedOrder` published but dead or misleading |
| F9 | Low | `lat.md/agent-readiness.md` wrongly claims `autoResumeDecision` has no caller; operator-pause rules contradict |
| F10 | Low | `predictedClearTick` and bump/telemetry read-outs are advisory, not decision inputs |
