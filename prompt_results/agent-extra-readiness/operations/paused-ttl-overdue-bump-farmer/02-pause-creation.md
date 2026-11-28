# 02 — Pause creation

## Question
Does a breakdown or operator gap create a paused order with a running clock?

## Documented intent
`lat.md/scheduler.md:49-53`: paused orders are persistent state with a machine hold and running age.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#pausedKindForReason:233-242` maps breakdown → `operator` pause; `#setPausedDay`/`pauseWorkOrder` stamp `pausedDay`/`pausedYearIndex`. `src/farmbench/engine/scheduler/index.ts:1924` calls `nightlyOperatorRelease` and `:1925` `releaseStaleMachine` each Night; repaired-machine recovery filters `pausedReason === 'machine breakdown'` at `:1477`. `MACHINE_HOLD_DAYS = 5` (`carry-over.ts:27`) and `#isStale:280-289` uses `> 5`.

## Verdict
**WORKS (source-verified).** Pause state and clock stamps are live mutations, not notices.

## Fix
None. A breakdown→repair→reactivate runtime probe is still absent (see `07-resume-probe.md`).

**Evidence:** source-verified (`carry-over.ts#pausedKindForReason`, `#isStale`, `scheduler/index.ts:1477,1924-1925`).
