# Warehouse receipt — entity readiness (re-run against current source)

Verdict: **Partially functional / receipt-specific instrument not simulated**. Generic pledge, payoff-gated release, lien guard and single settlement are live, but no warehouse-receipt record gates `grainWithReceiptsCents` or pledge eligibility; the receipt value is a label over total inventory. Economics not evidenced.

Parameters: seed `'3'`, ruleset `standard`, default 365-day opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. Evidence: **source-verified** / **committed-artifact**.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Not supported (WR-01) |
| 2 Eligibility and advance | `stage-02-eligibility-and-advance.md` | Not supported (WR-01/02) |
| 3 Pledge | `stage-03-pledge.md` | Functional (WR-02 scope) |
| 4 Sale guard | `stage-04-sale-guard.md` | Partial (WR-03) |
| 5 Payoff and release | `stage-05-payoff-and-release.md` | Functional |
| 6 Observation and alerts | `stage-06-observation-and-alerts.md` | Partial (WR-04) |
| 7 Settlement, NAV and failure modes | `stage-07-settlement-nav-failure-modes.md` | Functional |

Findings: WR-01..WR-04 (all source-verified, open). Details in `findings-and-fixes.md`; verification in `verification.md`.
