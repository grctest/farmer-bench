# Stage 3 — Pricing and settlement math (`operating line`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, `get_credit_status`. |
| Handler | Credit request derives rating from `creditRatingFromApplications`, ignores caller `rating`/`primePct`/`promotionalRateOffered`, caps amount by `creditProductCapCents`, computes `creditDecision`, `creditRateBps`, guarantee pricing from state (`finance-credit.ts:163-325`). |
| Engine | `creditDecision` (`credit.ts:215-273`), `creditRateBps` (`:677-686`), `emergencyMicroLoanDrawCents` (`:331-337`), `EMERGENCY_MICRO_PERIOD_PCT = 0.08` (`:116`). |
| Scheduler/Night | `interestAccrualNight` accrues line interest from published rate and sweeps negative cash into the line (`finance/lending-night.ts:78-100`); `settleDueCreditDisbursements` issues approved term loans (`:89`). |
| State/invariants | Integer-cent postings enforced by `postLedgerEntry` (`ledger.ts:141-168`); `finance.debtCents` reconciled by `syncDebt`. |
| Observation/alert | Response reports `rateBps`, `primePct`, `lagDays`, capped amounts, `ignoredArgs`. |
| Ledger/NAV | Draw/repayment/interest post balanced cash/loan legs; debt counted as liability in scoring. |
| Symbols | `credit.ts#creditDecision/#creditRateBps/#emergencyMicroLoanDrawCents`; `finance.ts#borrowOperatingLine/#requestEmergencyMicro`. |

**Evidence matrix:** pricing from persisted prime/standing — source-verified; bounded integer cents — source-verified for engine paths (the tool-level fractional gap is OL-03, stage 2).

**No new finding.** **Regressions:** positive — a draw at rating C prices at prime + published spread; negative — a caller `primePct` override is echoed as ignored and cannot change the posted interest.
