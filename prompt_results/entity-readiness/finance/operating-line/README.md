# Operating line — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** the `operating line` — revolving short-term credit line; published anchors `DEFAULT_PRIME_PCT = 8.0` and `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000`.
- **Persona:** an agent playing one 365-day season who reads terms, opens a draw, honours deadlines/covenants, settles once and tracks standing.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening finance state; **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no fixed-seed dispatcher probe, `bun test`, full check chain or live provider was run. Claims are **source-verified** or **committed-artifact**; none are runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Pricing from persisted prime/standing, eligibility gating, nightly accrual, covenant/lien gates, default memory, observation and balanced settlement all have live callers. Three gaps remain: caller-controlled flags in `get_credit_status` outside `whatIf`, a reputation terms multiplier that does not reach lending rates, and fractional draw amounts that are classified as harness faults rather than validation errors.
- **Economics: not verifiable** source-only.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| OL-01 | Medium | `get_credit_status` accepts caller filing/collateral flags even when `whatIf` is false, so the displayed decision can be forged while settlement ignores them. |
| OL-02 | Medium | `reputationTermsMultiplier` does not feed `creditRateBps` or nightly line-rate derivation; defaults are remembered via rating markers/lender reputation only. |
| OL-03 | Medium | Fractional `amountCents` on `borrow_operating_line` reaches `postLedgerEntry` and is classified `HARNESS_ERROR`. |
| OL-04 | Medium | No horizon guard on `request_credit` disbursement lag; a late request schedules cash beyond the scored year. |
| OL-05 | Medium | No entity-specific economics/repeatability evidence. |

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
