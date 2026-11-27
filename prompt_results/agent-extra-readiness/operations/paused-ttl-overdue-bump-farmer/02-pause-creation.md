# 02 — Pause creation

## Question
Does a breakdown or operator gap create a paused order with a running clock?

## Documented intent
Docs: paused orders are persistent state with a machine hold and a running age.

## Source-verified trace
`carry-over.ts#pausedKindForReason`:233-242 maps breakdown → `operator` pause (not weather/zone); `pauseWorkOrder` (`work-orders.ts`:~745) stamps `pausedDay`/`pausedYearIndex`. Night `releaseStaleMachine`:1925 and `nightlyOperatorRelease`:1924 run each Night. Repaired-machine recovery filters `pausedReason === 'machine breakdown'` (`scheduler/index.ts`:1477).

## Runtime probe
Not probed (no breakdown engineered).

## Verdict
**WORKS (source-verified)** — pause state and clock stamps are live.

## Finding and fix
No defect.

**Fix:**
