# 06 — Resume decision

Stage goal: confirm a scheduler tool calls `autoResumeDecision` and passes a monotonic day (not a bare crop-year day), and that the decision honours the cross-year TTL.

## Live-caller chain (source-verified)

`src/farmbench/engine/scheduler/carry-over.ts:658` (`autoResumeDecision`) is called from:

| Caller | File / line | Day passed |
|---|---|---|
| Night carry-over re-validation | `src/farmbench/engine/scheduler/index.ts:1854`, `:1956` | `currentDay: completedClock.day`, `currentYearIndex: completedClock.yearIndex` |
| `get_night_resume_plan` via `autoResumePlan` | `src/farmbench/tools/registry/scheduler.ts:1486` → `1495` | `resumeContextFor` (`:1550`) |
| `activate_work_order` (resume branch) | `registry/scheduler.ts:393` → `:412` | `resumeContextFor` |
| `get_work_order_resume` | `registry/scheduler.ts:1181` → `:1230` | `resumeContextFor` |
| `resume_work_order` | `registry/scheduler.ts:1317` → `:1393` | `resumeContextFor` |

`resumeContextFor` (`registry/scheduler.ts:1550`) supplies `currentDay: state.clock.day` **and** `currentYearIndex: state.clock.yearIndex`, and `windowOpen: resumeWindowOpen(order, day, yearIndex)`. `autoResumeDecision` then calls `pausedDays(order, currentDay, currentYearIndex)`, which converts both coordinates through `absoluteRunDay` (`carry-over.ts:403`). **The suspected crop-year-only bug is not present in any live caller.**

The Night path (`scheduler/index.ts:1854`, `:1956`) likewise passes `completedClock.yearIndex` and `overdueCancelDue`/`resumeWindowOpen` with `completedClock.yearIndex` (`:2419`, `:2491`).

`isPastAutoCancelThreshold` (`carry-over.ts:119`) is the single threshold comparator; it is used by the Night stale-cancel path (`scheduler/index.ts:2374`) and by `autoResumeDecision` (`carry-over.ts:675`), so the read and mutate paths cannot disagree.

## Read/write probe (seed 1, `probe-resume-read.seed1.ts`)

A paused order created at year 0 day 360, then the clock placed at year 1 day 16 (21 absolute paused days):

- `get_work_order_resume { work_order_id: 'WO-001' }` → `action: 'cancel'`, `decisionCode: 'WEATHER_WINDOW_CLOSED'`, `reason: 'paused 21 days, past the 21-day cap'`, `autoCancelPausedDays: 21`.
- `resume_work_order { work_order_id: 'WO-001', ... }` → `WEATHER_WINDOW_CLOSED` with `action: 'cancel'`; order transitions to `cancelled` and `machineId` is released.
- `get_night_resume_plan` outside the Night phase → `PHASE_NOT_ALLOWED` (expected; `declaredPhase: 'N'`, `enablingTool: 'advance_one_day'`).

In `probe-year-boundary.seed1.ts`, at year 1 day 2 `get_work_order_resume` returned a `hold` `SMOKE_RESTRICTED` (a smoke work-window closure took precedence over the resume), confirming the Night/hold ordering documented in `lat.md/scheduler.md#Carry-over and resume`. The TTL cancel check sits above the work-window check, so an expired pause cancels even while smoke holds are active.

## What works

- The monotonic-day contract holds in every live caller; a paused order resumes/cancels based on absolute days across the crop-year boundary.
- Read and mutate paths use the same comparator and produce the same `paused 21 days` cancel.

## What is broken or missing

- None in the `autoResumeDecision` seam. See `02` for the separate pause-kind issue (an operator pause can never be auto-resumed, by design).

