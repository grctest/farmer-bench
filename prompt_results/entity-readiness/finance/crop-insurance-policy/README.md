# Crop insurance policy — entity readiness (re-run against current source)

Verdict: **Partially functional**. Technical support: partial (premium billing, indemnity settlement, notices, lien/covenant gates live; open findings below). Economics: not evidenced by a fixed-seed entity-specific driver — a source-only audit cannot claim runtime profitability.

Audit parameters recorded for all evidence below: seed `'3'` (committed v6 fallback), ruleset `standard`, opening scenario default 365-day crop-year state, horizon 365 days plus one repeat year. No dispatcher probe was authorized; **runtime behavior is not re-probed**. Evidence classes used: **source-verified** (direct reads of current `src/farmbench/`), **committed-artifact** (dated files whose content is evidence only of their commit date).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Partial |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Functional (with CI-01 drift) |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Functional |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Partial |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Not supported |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Functional |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Partial |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not evidenced |

Findings: CI-01..CI-04 (all still reproduce). No prior finding was resolved by current source. See `findings-and-fixes.md`; verification in `verification.md`.
