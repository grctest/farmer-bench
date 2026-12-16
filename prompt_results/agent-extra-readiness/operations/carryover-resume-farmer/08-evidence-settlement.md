# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the rules hold, or is it cosmetic?

## What works

- **source-verified** cancellations and holds are persisted: the order status becomes
  `cancelled` with a `pausedReason`, and the Night pass pushes notices with stable ids
  (`NOTICE-STALE-PAUSED-*`, `NOTICE-OVERDUE-*`), which are persisted with the state.
- **source-verified** the resume pass writes `resumeAfterTick` on a hold with a restart delay
  (`scheduler/index.ts:1851-1859`) and clears it on resume (`clearResumeAfterTick`), so the
  decision is observable in state.
- **source-verified** `recordResume`/`createResumeTelemetry` (`carry-over.ts:832-848`) keep a
  telemetry trail of resumes.
- **committed-artifact** `lat.md/scheduler.md#Carry-over and resume` documents the bounds this audit traced.

## Gaps

- No committed test pins the exact boundary day for each cap (paused `>=`, overdue `>`, machine
  hold `>`), so an off-by-one change would pass.
- A mistyped resume-condition key or a non-paused order in the resume decision surfaces as a
  harness fault (stages 2 and 4).

## Fix

- Add boundary tests at days 4/5/6 (hold), 20/21/22 (paused cap) and 20/21/22 (overdue cap), plus
  a classification test for invalid conditions and non-paused resume input.
