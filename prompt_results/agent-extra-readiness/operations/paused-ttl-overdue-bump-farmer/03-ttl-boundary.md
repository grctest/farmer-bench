# Stage 3 — TTL boundary

Question: at `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?

## What works (source-verified)

- `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS` = 21 (`:90`).
  `isPastAutoCancelThreshold` (`:99-101`) is `daysPaused >= 21`, so an order exactly 21 days
  paused is past the bound.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` Night pass (`:2341-2369`)
  checks every paused status, requires `pausedDay !== null`, computes
  `pausedDays(carried, day, yearIndex) >= AUTO_CANCEL_PAUSED_DAYS` (`:2357-2358`), calls
  `cancelWorkOrder(carried, 'stale_paused_order')` (`:2360`) and emits a `STALE_PAUSED_ORDER`
  notice (`:2361-2368`). The whole block is gated by `pausedOrderCarryover.enabled !== false`.
- `pausedDays` (`carry-over.ts#pausedDays`, `:366-385`) uses absolute run days when the year
  index is present, so a pause spanning day 365→1 still hits the bound.
- `autoResumeDecision` (`carry-over.ts#autoResumeDecision`, `:654-664`) applies the same
  cancel when an agent or the Night resume plan tries to resume a 21-day pause, with reason
  `paused N days, past the 21-day cap`.
- The Night pass writes the cancelled state back (`scheduler/index.ts:2456`) and restores any
  abandoned transplant batch (`:2442-2455`), so cancellation is a real state mutation.

## What is broken (finding F1, F4 in `findings-and-fixes.md`)

- The Night path does **not** call `isPastAutoCancelThreshold`; it repeats the comparison
  inline. `lat.md/scheduler.md#Carry-over and resume` (`:71`) states it is "the single
  comparator shared by the night stale-cancel path and `autoResumeDecision`". That is false:
  live callers of `isPastAutoCancelThreshold` are `autoResumeDecision` (`:655`) and
  `engine/automation.ts#runNightAutomations` (`:614`), never the Night stale-cancel path.
  Both currently use `>=`, so the boundary agrees today; the single-authority guarantee is
  nevertheless unenforced and a future edit to the helper would not move the Night path.
- `cancelParityKindForOrder`/`isPausableCancelKind` (`:335-357`) are used by
  `autoResumeDecision` (`:652-656`) but not by the Night path; the docs (`:74`) claim the kind
  comes "only from" that helper with a threshold "shared by the night path and the resume
  check". Moreover `isPausableCancelKind` returns `true` for all four enum values, so the
  kind gate is vacuous even where it is called.

## Fix

- In `src/farmbench/engine/scheduler/index.ts:2357-2358`, replace the inline comparison with
  `isPastAutoCancelThreshold(pausedDays(carried, completedClock.day, completedClock.yearIndex))`.
- Update `lat.md/scheduler.md:71,74` to the real caller set (or add the kind helper to the
  Night path) and give `isPausableCancelKind` real semantics or remove it.

## Evidence

Static file/symbol plus live-caller chain:
`carry-over.ts#isPastAutoCancelThreshold ← autoResumeDecision (:655) ← scheduler/index.ts#
applyResumeDecisionPlan (:2224 via autoResumePlan :2466) and registry/scheduler.ts#
activate_work_order (:407) / resume_work_order (:1388) / get_work_order_resume (:1225)`.
Night caller: `scheduler/index.ts#createSchedulerSystem (:2357)` — inline, not the helper.
No runtime probe was run; boundary reasoning is from source only.
