# Stage 6 — Scheduling response

**Verdict: Holds work; rescheduling is manual and aggregate truth is lossy.**

## Design intent

The agent should reschedule blocked orders and have them settle when the window reopens.

## What works

- [source-verified] `autoResumeDecision` (`engine/scheduler/carry-over.ts:495-589`) holds paused orders on smoke/lightning/trafficability with the canonical code and enabling tool, and resumes only when gates clear.
- [source-verified] `schedulerToolEntries` exposes `resume_work_order`; the resume path re-validates against the current window (`scheduler.ts:1358,1424-1426`).

## What is broken or missing for the agent

- [source-verified] `observe-views.ts:1196` calls `assessWorkWindow(state, state.fields.some(f => f.trafficable))`, so one trafficable field makes the farm-level spray/harvest/outdoor verdict ignore frozen fields; the per-field block (`:1686`) uses `field.trafficable` correctly (M4).
- [source-verified] No `resumeAfter` consumer means "restart in 2 hours" is advisory only (H2); reopening requires a manual resume or an unrelated Night pass.

## How to fix

- Publish `workWindow` per field (keyed by field id) plus a `worstCase` aggregate in `projectWeatherView`, and add the timer-driven resume described in stage 4.

## Renewal (current source)

Stage is partial: `autoResumeDecision` (`carry-over.ts:495-589`) holds and re-validates blocked orders, but the farm-level observation collapses per-field trafficability via `.some()` (`observe-views.ts:1196`) (F4) and there is no timer-driven resume (F2).
