# Emergency microloan — entity readiness (re-run against current source)

Verdict: **Partially functional**. Cap, unique ids, ten-day repayment and once-per-period Night accrual are live; the advertised distress eligibility gate is absent and the provisional rate is not disclosed in the loan readout. Economics not evidenced.

Parameters: seed `'3'`, ruleset `standard`, default 365-day opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. Evidence: **source-verified** / **committed-artifact**.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and cap | `stage-01-identity-and-cap.md` | Functional |
| 2 Eligibility | `stage-02-eligibility.md` | Not supported (EM-01) |
| 3 Periodic interest | `stage-03-periodic-interest.md` | Partial (EM-02/03) |
| 4 Repayment and default | `stage-04-repayment-and-default.md` | Functional (EM-04) |
| 5 Solvency and NAV | `stage-05-solvency-and-nav.md` | Functional |

Findings: EM-01..EM-04 (source-verified, open). Details in `findings-and-fixes.md`; verification in `verification.md`.
