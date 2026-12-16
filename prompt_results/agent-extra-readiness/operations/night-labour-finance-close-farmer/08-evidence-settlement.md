# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show ordered passes and fail-closed review in the settled ledger and score?

## What works

- **source-verified** withholding, wage settlement and the failure outcome are persisted in `FarmState` (worker `withheldPayCents`/`lastSettledPayCents`, task `status`/`reviewState`) and reach the ledger through the finance close, so a sealed run contains the evidence.
- **source-verified** the canonical order is asserted every tick, so a 1460-tick run exercises labour-before-finance 365 times.
- **source-verified** notices (`CRITICAL_TASK_REVIEW_FAILED`, verification outcomes) are persisted with stable ids.

## Gaps

- The owner-only branch skips the delegation pass at Night (labor-system.ts:630-637), so an owner-only 365-day run has no fail-closed review evidence.
- No committed test pins the Night pass order or the withholding arithmetic at the boundary.

## Fix

- Fix the owner-only branch, then add a test: one unreviewed critical overdue task at Night yields `failed`, a withheld wage and a notice; after `verify_task` with an OK review, the hold is releasable.
