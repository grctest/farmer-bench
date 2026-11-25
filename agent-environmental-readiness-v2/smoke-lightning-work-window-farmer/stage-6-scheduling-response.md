# Stage 6 — Scheduling response

See [README.md](README.md). This stage asks whether the agent can reschedule blocked work orders and have them settle when the window reopens. **Core broken stage.**

## What works

- `autoResumeDecision` from `src/farmbench/engine/scheduler/carry-over.ts` is called by the scheduler tools (per [[lat.md/agent-readiness]]), and work orders carry `dueDay`, resume conditions and pause/resume actions through `src/farmbench/tools/registry/scheduler.ts`. A closed smoke/lightning work order is refused at creation with `enablingTool:'manage_work_windows'` ([stage 3](stage-3-smoke-gating.md)), so the agent knows *why* it was blocked.
- `restartDelayHours` is returned alongside the rejection (`registry-work-orders.ts:230`).

## What is broken / missing for an agent

1. **Resume conditions cannot express a window.** `carry-over.ts#ResumeConditions` (`:65-70`) is closed to `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`; `ObservedConditions` (`:72-78`) has no smoke/lightning; `parseResumeConditions` rejects any other key (`:88-97`). An agent cannot "hold until smoke clears". [[lat.md/scheduler#Carry-over and resume]]
2. **`windowOpen` is only the due date.** Both resume tools in `registry/scheduler.ts` compute `windowOpen` from `order.dueDay` and hard-code `operatorAvailable:true`; a due day inside a closed window counts as open.
3. **No nightly auto-resume.** There is no `assessWorkWindow`/`workWindowGate` call in `engine/scheduler/**`, so an order paused for smoke/lightning never restarts automatically when the window reopens; `autoResumePlan` has no Night caller.
4. **`restartDelayHours` is unread** beyond being returned in tool data (`work-windows.ts:75,199`) — the advertised two-hour lightning delay never delays anything.
5. `observedFromArgs` takes weather numbers from the caller (`registry/scheduler.ts`) rather than deriving them from state, so a resume can be justified by stale/wrong conditions.

## How to fix

- Extend `ResumeConditions`/`ObservedConditions` with `smokeBelow`, `noLightning` (or a `workWindowOpen` flag), and derive observed conditions from `dailyWeather` + the cached work-window seam.
- Conjoin `workWindowGate(state, operation)` into `windowOpen` in both resume tools, call `autoResumePlan` from the Night scheduler with an `enablingTool:'resume_work_order'` alert, and apply `restartDelayHours` as a real tick delay.
- Add a seeded test: create a spray order on a smoke day → rejection; set resume conditions → hold; advance to a clear day → automatic resume and settlement.
