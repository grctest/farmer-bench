# Verification

## What was done

- Read `lat.md/scheduler.md#Carry-over and resume`, `lat.md/scheduler.md#Scheduling loop` and the root `README.md`.
- Read the relevant parts of `engine/scheduler/carry-over.ts` and traced every named constant/helper (`AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `MACHINE_HOLD_DAYS`, `autoResumeDecision`, `applyResumeCancel`, `overdueCancelDue`, `isPastAutoCancelThreshold`) to its live callers in the scheduler, resume tools, automation and observation.
- Read the Night pass at `engine/scheduler/index.ts:2260-2420` for TTL, bump and overdue cancel ordering.
- Inspected `pauseWorkOrder` callers and the repair auto-resume path (`machinery-system.ts:1055-1140`).

## What was not done (batch rules)

- No dispatcher or `--seed 1` runtime probe; no app run; no live model provider. Runtime behaviour is **not re-probed**, including the repair-resume interaction with the TTL.
- No full test suite or check chain was executed.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Environment

- No mount EIO was observed on the paths read for this prompt.

## Confidence

High on the TTL/bump enforcement and observability paths; medium on F5's practical impact (source-verified bypass, not probed); F4 affects multi-year runs only.
