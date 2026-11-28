# 06 — Scheduler passes

## Question
Do nightly scheduler passes run after the standing rules, in order?

## Documented intent
`lat.md/scheduler.md#Scheduling loop`: standing rules, then paused carry-over/cancel and operator/machine release, then dispatch.

## Source-verified trace
Inside `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run`:
1. `runNightAutomations` at `:1858` and `AUTOMATION_EXECUTED` notices at `:1865-1880`;
2. paused TTL/stale/overdue handling at `:1881-1995` (inline cancels at `:1905`, `:1962`);
3. `autoResumePlan`/`applyResumeDecisionPlan` at `:2004-2027` and telemetry at `:2028-2054`;
4. reserve-applied `runScheduler` at `:2059-2073`.

This order matches `scheduler.md:45` and contradicts `scheduler.md:61` (see `04-tick-wiring.md`).

## Verdict
**WORKS in source order; High doc inconsistency remains.**

## Fix
Align `scheduler.md:61` with the implemented order; separately fix the bypassed cancel paths documented in prompts 07/13.

**Evidence:** source-verified (`scheduler/index.ts:1858-2073`, `scheduler.md:45,61` committed-artifact).
