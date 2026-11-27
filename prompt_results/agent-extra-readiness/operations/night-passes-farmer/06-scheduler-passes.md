# 06 — Scheduler passes

## Question
Do nightly scheduler passes run after the standing rules, in order?

## Documented intent
Docs: standing rules then night carry-over/cancel then dispatch (`scheduler.md#Scheduling loop`).

## Source-verified trace
In `createSchedulerSystem`: `runNightAutomations` at :1858; automation notices appended at :1865-1880; paused TTL/stale/overdue handling at :1881-1995; `autoResumePlan`/`applyResumeDecisionPlan` at :2004-2027; reserve-applied `runScheduler` at :2059-2073.

## Runtime probe
Not probed.

## Verdict
**WORKS** in source order (rules before dispatch), contradicting the 'after the scheduler pass' prose in `scheduler.md#Standing night automations` (see 04).

## Finding and fix
Align documentation with the implemented order.

**Fix:** High
