# Forward marketing contract — entity readiness (re-run against current source)

Verdict: **Partially functional**. Forward delivery/payment deadlines are now disclosed across years; term readout prices every contract off the corn quote and force-majeure status is caller-labelled. Economics not evidenced.

Parameters: seed `'3'`, ruleset `standard`, default 365-day opening state, horizon 365 days + repeat year. No dispatcher probe authorized; runtime **not re-probed**. Evidence: **source-verified** / **committed-artifact**.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Functional |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Functional |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Functional |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Functional (FWD-03 fixed) |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Functional |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Partial (FWD-01/02) |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Partial (FWD-02) |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not evidenced |

Findings: FWD-01, FWD-02, FWD-04 open; **FWD-03 now-fixed**. Details in `findings-and-fixes.md`.
