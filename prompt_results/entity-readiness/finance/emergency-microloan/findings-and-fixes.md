# Findings and fixes — Emergency microloan (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Fully functional**. Technical support: Distress gate, cap, 10-day charge period, once-per-period Night accrual, due-day servicing and remembered default are live. Economic result: No entity economics evidence; no runtime provider run.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`.

## Open findings

### EM-03 — Loan readout understates the obligation
`get_lender_status` publishes each `termLoans` row with `annualInterestBps: loan.annualInterestBps` (`tools/registry/finance.ts:1208`). Microloan draws are issued with `annualInterestBps: 0` (`finance.ts:646`) while Night charges 8% per period, so the agent sees a zero-rate loan. **source-verified.**
- Exact fix: for loans carrying `EMERGENCY_MICRO_LOAN_PREFIX`, publish `periodRatePct`, `periodDays`, `chargedThroughDay` and a derived annual-equivalent field instead of relying on `annualInterestBps`.
- Positive regression: readout interest fields match the Night charge schedule.
- Negative regression: a standard term loan keeps its bps representation unchanged.

### EM-04 — Id reuse after same-day repayment
`requestEmergencyMicro` builds the id from `${prefix}${yearIndex}-${day}-${termLoans.length+1}` (`finance.ts:642`). `serviceDueTermLoans` removes repaid loans from `termLoans` (`:584`), so a second draw on the same day after repayment can regenerate the same id; `issueTermLoan` then throws `TypeError` (`:389-391`) which the tool maps to `INVALID_AMOUNT`. Cross-season reuse is prevented by the year/day prefix. **source-verified.**
- Exact fix: derive the sequence from a monotonic counter (or retain closed ids) so a closed id is never regenerated; return a specific `DUPLICATE_LOAN_ID` code if a collision is detected.
- Positive regression: draw, repay and draw again on the same day yields two distinct ids.
- Negative regression: a forged `loanId` argument cannot override engine id authority.


## Resolved since the prior audit

None. This pack was absent from the prior deliverables; all findings are newly derived from current source. Cap/rate/id constants, once-per-period accrual, Night wiring, due-day servicing, default memory and NAV treatment are verified present, not findings.


- **Resolved:** EM-01 — draw handler calls `credit.ts#emergencyMicroDistressReason` and returns `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'`. Evidence: **source-verified**.
- **Resolved:** EM-02 — response publishes `periodRatePct`, `periodDays`, `annualEquivalentPct`/`Bps` and `interestChargedPerPeriodCents`. Evidence: **source-verified**.
- **EM-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **EM-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
`emergencyMicroLoanDrawCents` cap, `EMERGENCY_MICRO_LOAN_PREFIX` authority, `emergencyMicroLoanInterestCents` bounds, `microInterestChargedThroughDay` anti-compounding, Night accrual caller, ten-day due date, single balanced postings, remembered default and NAV debt bucket — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Fully functional**. Core gap: EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
