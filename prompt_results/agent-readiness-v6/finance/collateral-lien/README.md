# Collateral and lien — entity readiness (re-run against current source)

Verdict: **Partially functional**. Canonical alias schema parity is fixed; the shared sale guard is widely wired; residual schema gaps remain on alias tool names and the `whatIf` lender readout. Economics not evidenced.

Parameters: seed `'3'`, ruleset `standard`, default 365-day opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. Evidence: **source-verified** / **committed-artifact**.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Functional |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Functional |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Partial (LIEN-04) |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Functional |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional (LIEN-03 recount) |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Partial (LIEN-02) |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Partial (LIEN-02/04) |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Functional |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not evidenced |

Findings: LIEN-02, LIEN-03, LIEN-04 open; **LIEN-01 now-fixed**. Details in `findings-and-fixes.md`.
