# Stage 3 - Notice window

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `non-crop-insurance.ts#CLAIM_NOTICE_DAYS` (98), `#claimNoticeMet` (101), `#nonCropObservedLoss`, `src/farmbench/tools/registry/insurance.ts:1174`, `:1566`, `:1600`.

## What works

`claimNoticeMet(lossDay, reportedDay, 30, alreadySettled)` requires `reportedDay - lossDay <= 30`, refuses a report before the loss, and refuses an already-settled claim. The claim tools derive `reportedDay` from the clock and the loss day from the observed loss record (`nonCropObservedLoss`), ignoring a caller `reportedDay` (echoed in `ignoredArgs`); a caller `lossDay` is only reported back as `callerLossDay`. A caller cannot waive the deadline or backdate the report.

## What is broken

No defect: the window is state-derived and enforced before payout.

## Fix

None.
