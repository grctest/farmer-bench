# Stage 6 — Failure

Question: does `writeDownCoopFailure` wipe equity and reduce NAV, not just log a notice?

## What works

- **source-verified** `writeDownCoopFailure` requires a `coop_failure:<year>` application and no prior `coop_failure_written:<year>`, then posts a balanced `losses` debit / `coop_equity` credit for the entire ledger `coop_equity` balance, appends `NOTICE-COOP-FAILURE-<year>`, zeroes `equityCents` and `membershipShares`, records `failedYearIndex`, and penalizes both the co-op neighbour standing and `COUNTERPARTY.coopContract` reputation (`src/farmbench/engine/coop-system.ts:474-560`).
- **source-verified** It is called from the Night sweep after `scheduleEngineCoopFailure` (`lending-night.ts:118-119`).
- **source-verified** The failure marker can be produced by the engine (`scheduleEngineCoopFailure` on day 365 when a call defaulted, `coop-system.ts:153-173`) or by the `record_coop_failure` tool (`tools/registry/finance.ts:2486-2520`).

## What is broken

- **source-verified** The write-down clears the *ledger* asset but the state equity is zeroed too; the 15% NAV haircut applied to the pre-failure value means the NAV loss (85% of equity) is smaller than the book loss (100%). The notice reports the book figure and the advisory member loss, not the NAV delta.
- **source-verified** The failure requires the scheduled marker; a defaulted call does not immediately fail the co-op until day 365.

Fix: report both the book write-down and the NAV delta in the notice.
