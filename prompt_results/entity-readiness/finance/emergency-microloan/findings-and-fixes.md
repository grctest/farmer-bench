# Findings and fixes — emergency microloan

Severity: Critical = core-loop blocker/state corruption/mint/harness crash; High = advertised capability dead/materially misleading/exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

Verdict: **Partially functional** (technical partial; economics not evidenced). All findings re-derived 2026-11-28.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| EM-01 | High | source-verified | open | No distress eligibility gate on the draw |
| EM-02 | Medium | source-verified | open | Provisional 8%-per-10-day rate (~292% annualized) not flagged in tool output |
| EM-03 | Medium | source-verified | open | Loan readout reports `annualInterestBps: 0` despite the periodic charge |
| EM-04 | Low | source-verified | open | Id reuse rejects a second same-day draw after repayment |

## Finding detail

### EM-01 — No distress eligibility gate
`tools/registry/finance.ts:382-435` validates only that `amountCents`/`amount` is a positive safe integer, clamps via `emergencyMicroLoanDrawCents`, then calls `requestEmergencyMicro`. Neither the handler nor `finance.ts#requestEmergencyMicro:626-660` reads cash, NAV or any distress predicate. A solvent farm can draw the full 500,000c; the prompt's stage 2 ("a solvent farm with no distress cannot draw") is not implemented. **source-verified.**
- Exact fix: add a published state-derived distress predicate (e.g. cash below a threshold or negative free cash flow) in the `request_emergency_micro` handler; return `NOT_ELIGIBLE` with no posting otherwise.
- Positive regression: a distressed farm draws once up to the cap and posts cash/debt.
- Negative regression: a solvent farm's request returns `NOT_ELIGIBLE` with unchanged cash and `termLoans`.

### EM-02 — Provisional rate reported as a finding (not adjusted)
`credit.ts#EMERGENCY_MICRO_PERIOD_PCT = 0.08` is charged every 10 days (`finance.ts:506`), i.e. about 292% annualized over 36.5 periods. Per the prompt guardrail the rate is reported, not changed. **source-verified.**
- Exact fix: publish the provisional status and annualized equivalent in the draw response and lender status output; do not silently present it as a normal annual rate.
- Positive regression: draw output discloses `periodRatePct:8`, `periodDays:10` and the provisional flag.
- Negative regression: no caller rate can change the charged rate.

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

## Now-fixed / resolved items (verified against current source)
None. This pack was absent from the prior deliverables; all findings are newly derived from current source. Cap/rate/id constants, once-per-period accrual, Night wiring, due-day servicing, default memory and NAV treatment are verified present, not findings.

## Verified present (no finding)
`emergencyMicroLoanDrawCents` cap, `EMERGENCY_MICRO_LOAN_PREFIX` authority, `emergencyMicroLoanInterestCents` bounds, `microInterestChargedThroughDay` anti-compounding, Night accrual caller, ten-day due date, single balanced postings, remembered default and NAV debt bucket — all **source-verified**.
