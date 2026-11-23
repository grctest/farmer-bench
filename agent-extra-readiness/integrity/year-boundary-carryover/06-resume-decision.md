# Stage 6 — Resume decision

## Question

Does a live scheduler tool call `autoResumeDecision`, and does that caller pass a monotonic day rather than a resetting crop-year day? Are the bounded caps and the closed-window/sunk-cost rules honored after day 365?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41): "`autoResumeDecision` is the re-validation state machine: a closed window cancels with a sunk-cost booking, an operator pause is never auto-resumed, and unmet gates hold the order until fresh conditions are observed." `lat.md/engine-support.md#Rules and calibration` also names `workOrderResumePriority` and `autoResumeAllowed` as resume policy helpers. The prompt for this audit explicitly warns that `autoResumeDecision` has live scheduler-tool callers and that the bounded caps must be probed rather than assumed orphaned.

## What works

- `autoResumeDecision` is **not** orphaned. Live callers: `tools/registry/scheduler.ts:898` (`get_work_order_resume`) and `:1029` (`resume_work_order`, which mutates order state at `:1050+`), plus `autoResumePlan` in `carry-over.ts:387-395` called by `scheduler/index.ts:1098`. The public barrels also re-export it (`public/engine.ts:309`).
- The state machine's branches are real. Helper probe: an order paused 0:358 evaluated at 1:7 with `windowOpen: true` returns `resume` (because the TTL cannot see 14 elapsed days — the defect, not a pass); with a closed window the resume-decision probe at 0:350 returned `cancel/WEATHER_WINDOW_CLOSED` with `sunkCostCents`, and `get_work_order_resume` returned the same `decisionCode`.
- `autoResumeAllowed` has a live caller at `scheduler.ts:890`; `sortPausedOrdersForResume` at `scheduler.ts:415`.

## What is broken or missing for an AI agent

- Both tool callers pass a **crop-year** day, not a monotonic one: `scheduler.ts:899` and `:1030` use `currentDay: state.clock.day`, so at `1:27` a pause begun at `0:350` is treated as 0 days old (probe `afterBoundary.pausedDaysHelper: 0`). The 21-day cap cannot fire through the tool surface either.
- The night re-validation at `index.ts:1098-1104` passes `currentDay: completedClock.day` **and hardcodes `windowOpen: true`**. The resume-decision probe at `0:350` gave an order `dueDay=340` (window closed) and unmet gates; `get_work_order_resume` correctly said `cancel/WEATHER_WINDOW_CLOSED`, but the night telemetry recorded `plannedResumes: 1` — the cancel branch is unreachable in the night pass because `windowOpen` is never computed.
- That night `autoResumePlan` result is **advisory-only**: lines 1105-1124 only count `resume` decisions into `extendedSystems.resumeTelemetry.plannedResumes`. No order status changes from the plan. A metric that cannot change a decision is not a working re-validation path.
- Automatic resume in `runScheduler` bypasses the state machine entirely: the `paused_weather`/`paused_zone_blocked` loop at `index.ts:792-846` resumes on trafficability + free operator + machine, without calling `autoResumeDecision` or checking `resumeConditionsMet`; the machine-breakdown recovery at `:848-908` has its own conditions. With `min_soil_temp: 100` (impossible) and `wind_below: 0`, a seeded order was auto-resumed and `complete` by `0:11` (`telemetry.resumeCount: 1`), even though `autoResumeDecision` would have held it on unmet gates.
- Two published helpers have no live caller in `src/`: `workOrderResumePriority` (`operational-rule-helpers.ts:8`, only re-exported by `public/engine-misc.ts:104`) and `recordPriorityOverride` (`carry-over.ts:444`, only re-exported by the public barrels).

## Fix

1. Change `scheduler.ts:899` and `:1030` to pass `absoluteRunDay(state.clock.yearIndex, state.clock.day)`.
2. Compute real `windowOpen` in the night pass from `order.dueYearIndex`/`dueDay` and the completed clock, then **apply** each `autoResumeDecision` (cancel + sunk-cost booking, hold, or resume) instead of only counting it; or delete the telemetry-only call and document that automatic resume is governed by `runScheduler`.
3. Gate the two automatic resume loops in `scheduler/index.ts` on `autoResumeDecision` + `resumeConditionsMet`, so a closed window or unmet gate cannot be auto-resumed.
4. Either wire `workOrderResumePriority`/`recordPriorityOverride` into the scheduler or remove them from the public surface.

## Evidence citations

`carry-over.ts:330-395,444`; `tools/registry/scheduler.ts:890,898-916,1029-1047`; `scheduler/index.ts:792-908,1094-1124`; `operational-rule-helpers.ts:8,13`; `public/engine-misc.ts:94,104`; probes `resume-decision.ts` (`toolDecision cancel`, `plannedResumes: 1`, order not resumed/cancelled, 7 bumps) and `e2e.ts` (`resumeToolAfter: WORK_ORDER_PAUSED` at true 42 days).
