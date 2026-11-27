# Term loan — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** the `term loan` — longer-dated amortising loan; terms `issueTermLoan`, `refinance_loan`, collateral requirements, `creditDecision`.
- **Persona:** an agent playing one 365-day season who reads terms, opens the position, honours deadlines/covenants, settles once and tracks standing.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening finance state; **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no dispatcher probe, `bun test`, full check chain or live provider was run. Claims are **source-verified** or **committed-artifact**; none are runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Term issuance via `request_credit` derives principal/rate/due date from `creditDecision`, Night accrual/service/rollover are live, covenant and lien gates apply, defaults are remembered, and settlement posts balanced entries. Gaps: caller filing flags in `get_credit_status`, reputation terms multiplier not wired into rate, fractional amounts misclassified, and no horizon guard on disbursement lag.
- **Economics: not verifiable** source-only.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| TL-01 | Medium | `get_credit_status` accepts caller filing/collateral flags outside `whatIf`. |
| TL-02 | Medium | `reputationTermsMultiplier` does not feed term-loan pricing. |
| TL-03 | Medium | Fractional amounts can reach ledger posting and be classified `HARNESS_ERROR`. |
| TL-04 | Medium | `request_credit` schedules disbursement beyond day 365 without a horizon guard. |
| TL-05 | Medium | No entity-specific economics/repeatability evidence. |
| TL-06 | Low | `refinance_loan` bypasses `issueTermLoan`'s duplicate-id guard and capitalizes the fee without a cash leg. |

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Functional |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Partially functional |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Functional |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Functional |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Partially functional |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Partially functional |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Partially functional |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not verifiable (economics) |

`verification.md` records exact symbol status and evidence class.
