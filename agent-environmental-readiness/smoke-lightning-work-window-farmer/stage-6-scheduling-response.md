# Stage 6 — Scheduling response

The persona must pause work when the window closes and resume it when the window reopens. The scheduler exposes real pause/resume tooling and the verdict helper is reachable, but none of it speaks the work-window language: resume gates have no smoke or lightning key, `windowOpen` means "before due date," and the nightly scheduler never auto-resumes anything. An agent can reschedule work, but not *in response to this window*.

## What works

- Work orders are a real mutation path with a capacity-bounded scheduler (`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#runScheduler`; [[lat.md/scheduler#Scheduling loop]]). Tools `pause_work_order` (`tools/registry/scheduler.ts:283`), `set_resume_conditions` (`:924`) and `resume_work_order` (`:986`) exist, validate the order id, and write real `state.workOrders` updates.
- `autoResumeDecision` is **reachable** from the public tool surface through `get_work_order_resume` (around `tools/registry/scheduler.ts:890`) and `resume_work_order` (`:1028`), which re-validate a paused order and can activate it. (Note: [[lat.md/agent-readiness#Agent readiness audits]] still claims this helper has no caller — source has since wired it into the scheduler tool.)
- `resumeConditionsMet` checks attached gates against observed conditions and returns a boolean (`engine/scheduler/carry-over.ts:111-140`); `setResumeConditions` validates and stores a bounded condition object (`:66-87`). Paused-order carry-over, overdue priority and the 21-day auto-cancel cap are real (`carry-over.ts:330-375`, [[lat.md/scheduler#Carry-over and resume]]).

## What is broken or missing for an AI agent

- **Resume gates cannot express smoke or lightning.** `ResumeConditions` is a closed set: `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks` (`engine/scheduler/carry-over.ts:44-47,59-63`), and `parseResumeConditions` throws `unsupported resume condition` for anything else (`:73-76`). There is no `smoke_below`, `no_lightning` or `window_open` gate, so an agent cannot say "hold this spray until the smoke window reopens."
- **`windowOpen` is only the agronomic due date.** Both `get_work_order_resume` and `resume_work_order` build the decision with `windowOpen: order.dueDay === null || state.clock.day <= order.dueDay` (`tools/registry/scheduler.ts:900,1031`). `autoResumeDecision` cancels when that is false (`carry-over.ts:351-357`). The consolidated work window is never consulted, so a due date that falls on a closed smoke/lightning day counts as "open."
- **Observed conditions are caller-supplied, not state-derived.** `observedFromArgs` reads `soilTempC`, `soilMoistureMm`, `windMps` and `rainNextTicks` from tool arguments and returns `undefined` if any is non-finite (`tools/registry/scheduler.ts:1091-1100`). An agent that omits them gets `resumeConditionsMet` skipped; an agent that supplies them can assert any weather it likes. There is no bridge from `assessWorkWindow` to a resume decision.
- **No nightly auto-resume.** `autoResumeDecision` / `autoResumePlan` are called only by the scheduler tools; the Night scheduler pass (`engine/scheduler/index.ts#runScheduler`) does not invoke them. A window that reopens overnight does not restart any order on its own — the agent must notice and call `resume_work_order` manually, but (per stage 1) the reopening is not in a default observation.
- **`operatorAvailable: true` is hard-coded** in the `resume_work_order` decision context (`tools/registry/scheduler.ts:1031-1034`), so the safety/capacity check there is weaker than the tool description implies.

## How to fix

- Extend `ResumeConditions` (`engine/scheduler/carry-over.ts:44-63`) with `smoke_below` and `no_lightning` (plus `work_window_open`), and extend `ObservedConditions` so `resumeConditionsMet` can compare against values derived from `assessWorkWindow` rather than only caller arguments.
- Replace the `order.dueDay`-only `windowOpen` in `tools/registry/scheduler.ts:900,1031` with a conjunction of the due date and `assessWorkWindow(state, field.trafficable)` for the order's field/operation, and replace `operatorAvailable:true` with the real binding/capacity check used by `runScheduler`.
- Add a `observedFromState` helper in `tools/registry/scheduler.ts` that fills soil temperature/moisture, wind and rain from `dailyWeather`/field state (`engine/weather.ts`, `engine/soil.ts`) and smoke/lightning from the cached seam; keep an explicit override only for documented scenarios.
- Call `autoResumePlan` from the Night scheduler (`engine/scheduler/index.ts#runScheduler`) or a nightly domain pass so orders held by a closed window resume automatically when it reopens, emitting an alert with `enablingTool:'resume_work_order'` when manual confirmation is required. Add a seeded test: close window → pause → reopen → order settles in the same season.

## Evidence

Source-verified: `engine/scheduler/carry-over.ts:44-47,59-76,111-140,330-375,388-394`; `tools/registry/scheduler.ts:263,283,890,900,924,986,1028-1034,1091-1100`; `engine/scheduler/index.ts#runScheduler`; `engine/work-windows.ts#assessWorkWindow`; `tests/unit/engine/paused-order-carryover.test.ts:146-263`. Runtime scheduler probe unavailable (environment EIO), see folder README.
