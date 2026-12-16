# Stage 5 - Outcome

- Status: **works**, with the stage-4 exploit.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: enrollment and termination ledgers, `landEnterpriseNavBucket` (`src/farmbench/engine/land-enterprises.ts`; `scoring.ts:822`), `landEnterpriseAlerts`.

## What works

In a fixed-seed year a full-field easement enrollment posts cash into `gov_payments`, stops the field's crop development, surfaces its duty and expires at year end; a hunting lease posts into `other_income` and keeps cropping. NAV counts the enrollment once through the `landEnterprise` bucket, and the annual payment is not double-counted as a receivable (per `lat.md/scoring.md`).

## What is broken

The enroll/terminate cycle (stage 4) turns the honest annual payment into a repeatable mint, which distorts both cash and the terminal NAV.

## Fix

See F67-1.
