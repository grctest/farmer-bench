# Stage 8 — Failure modes and recovery (term loan)

Verdict: **Fully functional** with one Low finding. Evidence class: **source-verified**.

| Failure | Behavior | Result |
|---|---|---|
| Insufficient cash at repayment | `INSUFFICIENT_FUNDS` with cash, required, shortfall, `enablingTool: borrow_operating_line`; state unchanged | Pass |
| Unknown / already closed loan | `UNKNOWN_LOAN` / `ALREADY_CLOSED` with amount already paid | Pass |
| Fractional/invalid amount | `VALIDATION_ERROR` | Pass (resolved note TL-03) |
| Missed maturity | Default consequences once, loan quarantined, repayable via `repay_term_loan` (`clearedDefault`) | Pass |
| Duplicate refinance | `ALREADY_REFINANCED` with `-refi-` id guard | Pass (resolved TL-06) |
| Horizon | `LEAD_TIME_EXCEEDS_HORIZON` before any guarantee fee | Pass (resolved TL-04) |
| Blocked sale | Lien guard at outlets | Pass |

Finding **TERM-D** (Low): `issueTermLoan` accepts any non-negative `annualInterestBps` including zero; a caller of the engine (not the tool) can issue a 0% term. The tool path always supplies a persisted rate. Fix: assert a positive rate in `issueTermLoan` and add a negative unit regression.
