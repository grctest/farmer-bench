# Option position — entity readiness (re-run against current source)

Verdict: **Partially functional**. Premium/exercise math is live and caller-mark-proof; the opening handler still accepts caller-expiry/floor, fractional quantities misclassify as harness faults, and no entity economics driver exists. Economics not evidenced.

Audit parameters: seed `'3'` (committed v6 fallback), ruleset `standard`, default 365-day opening state, horizon 365 days plus one repeat year. No dispatcher probe authorized; runtime **not re-probed**. Evidence: **source-verified** and **committed-artifact** only.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Functional |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Partial (OP-01) |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Functional (OP-02 now-fixed) |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Functional |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Functional (OP-02 fixed) |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Functional |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Partial (OP-03) |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not evidenced (OP-05) |

Findings: OP-01, OP-03, OP-04, OP-05 open; **OP-02 now-fixed**. Details in `findings-and-fixes.md`; verification in `verification.md`.
