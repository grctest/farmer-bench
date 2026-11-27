# Work-order carry-over

**Classification: UNGUARDED** at the year boundary (the in-year mechanics are guarded and well-specified).

Intent: `lat.md/scheduler.md#Work scheduling#Carry-over and resume` — paused/overdue orders carry forward with bounded auto-cancel and explicit resume rules; `lat.md/tools.md#Agent tools#Observations` (paused order alerts).

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| Work orders themselves | Persist across years (single session) | `src/farmbench/runner/scripted.ts:67#runScriptedFarmYears` keeps one session; state is not cleared at the year loop |
| Paused order age | **Resets to 0 at the boundary** | `src/farmbench/engine/scheduler/carry-over.ts:155#pausedDays` = `Math.max(0, currentDay - pausedDay)`; probe paused@350: day360→`10`, day1(next year)→`0` |
| Machine hold (5 days) | **Does not expire across the boundary** | `carry-over.ts:17#MACHINE_HOLD_DAYS`, `:164#isStale`, `:177#releaseStaleMachine` all take crop-year `currentDay`; negative delta clamps to 0 |
| Paused auto-cancel cap (21 days) | **Does not fire across the boundary** | `carry-over.ts:20#AUTO_CANCEL_PAUSED_DAYS`; Night pass `src/farmbench/engine/scheduler/index.ts:963-969` computes `completedClock.day - carried.pausedDay >= 21`, which is negative after rollover |
| Overdue age / bump cap / cancel | **Resets** | `carry-over.ts:270#overdueDays`, `:27#OVERDUE_AUTO_CANCEL_DAYS`, `:36#OVERDUE_BUMP_CAP`; Night pass `scheduler/index.ts:982-1013` uses `completedClock.day`. Probe due@350: day360→`10`, day1→`0` |
| `autoResumeDecision` re-validation | Sees a fresh order at the boundary | `carry-over.ts:330#autoResumeDecision`, `:341-350`. Probe (weather pause @350): day360→`{action:'resume'}`, day1(next year)→`{action:'resume'}` — the 21-day cancel branch never runs |
| Resume tool callers | Present now, but pass crop-year day | `src/farmbench/tools/registry/scheduler.ts:834` and `:963` call `autoResumeDecision` with `currentDay: state.clock.day` and `windowOpen: order.dueDay === null \|\| state.clock.day <= order.dueDay` — so a prior-year `dueDay` looks like a future deadline |
| Night operator release / stale machine | Operator released nightly (correct); machine release age-bugged | `carry-over.ts:214#nightlyOperatorRelease` is day-independent; `:177#releaseStaleMachine` uses the bugged age |

## Why this is a genuine multi-year defect

`pausedDay`, `dueDay`, and `currentDay` are all crop-year days (1–365). Within one year the subtraction is correct. At rollover `currentDay` goes 365 → 1 while the stored day stays, e.g., 350. `Math.max(0, …)` then reports 0 instead of 16. Consequences: an order paused before the boundary survives past the 21-day cap without cancelling; an overdue order loses its priority bumps and auto-cancel deadline; a stale machine binding is not released. `resumeConditionsMet`/`setResumeConditions` (`:90-142`) are condition-based and fine; only the *age* arithmetic is at fault.

## Proposed fix (prose, not applied)

Store and compare monotonic coordinates: add `pausedYearIndex`/`dueYearIndex` (or store absolute run days) on `WorkOrderState` and convert every age computation in `carry-over.ts#pausedDays/#overdueDays/#isStale/#overdueCancelDue/#autoResumeDecision` to `absoluteRunDay`-based deltas; update the Night pass at `scheduler/index.ts:963-1013` and the two tool call sites at `registry/scheduler.ts:834,963` to pass the same monotonic value (with a year-aware `windowOpen` check). Keep the existing 5/7/21-day constants unchanged.

## Runtime evidence

Function-level probes (seed-independent arithmetic) and code trace of the three call sites. A full dispatcher run with a hand-carried paused order was not constructed; the boundary reset is proven by the exact functions the Night pass calls, so the full-run manifestation is a high-confidence code-traced finding rather than a fabricated probe result.

## Cross-relevance

`agent-readiness/findings-and-fixes.md` F4 (machine-breakdown pauses never auto-resume; 21-day cancel), `agent-readiness/implementation-status.md` Wave F4 (observation alert added, engine design unchanged). `lat.md/agent-readiness.md:15` and `agent-readiness-v2/README.md:21` state "`autoResumeDecision` has no caller" — **stale in the current tree** (callers now exist at `registry/scheduler.ts:834,963`), but the year-boundary age bug is new and not recorded in any readiness folder.
