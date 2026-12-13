# Term loan - individual-entity audit (fresh run)

Entity: `term loan` - longer-dated farm loan recorded in `finance.termLoans`
(principal, annual rate, due year/day) issued by credit disbursement, dealer
financing or refinance. Prompt: `prompts/plan-prompt/finance-02-term-loan.md`.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partial** - issuance validates terms and posts cash once,
  interest accrues nightly, the due loan is serviced from cash/the line, default
  consequences are remembered once, standing prices the rate, and the balance is
  in NAV. The instrument is not amortising (interest-only with a balloon), and a
  defaulted loan has no agent cure path.
- Economic result: **Not established** - no fixed-seed 365-day run was executed
  (source-only audit; runtime not re-probed).

## Persona record

| Item | Value |
| --- | --- |
| Seed | `audit-tl-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (no term loans; 5,000,000c operating line) |
| Horizon | 365 days |

## Stage index

| # | Stage | Document | Verdict |
| --- | --- | --- | --- |
| 1 | Identity and terms | [stage-01-identity-terms.md](stage-01-identity-terms.md) | Pass |
| 2 | Opening and eligibility | [stage-02-opening-eligibility.md](stage-02-opening-eligibility.md) | Pass |
| 3 | Pricing and settlement math | [stage-03-pricing-settlement.md](stage-03-pricing-settlement.md) | Partial |
| 4 | Nightly life and deadlines | [stage-04-nightly-life-deadlines.md](stage-04-nightly-life-deadlines.md) | Partial |
| 5 | Cross-instrument gates | [stage-05-cross-instrument-gates.md](stage-05-cross-instrument-gates.md) | Pass |
| 6 | Reputation and standing | [stage-06-reputation-standing.md](stage-06-reputation-standing.md) | Pass |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Pass |
| 8 | Failure modes and recovery | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) | Partial |
| 9 | Profit, invariants and repeatability | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
2 Medium, 1 Low. Method: [verification.md](verification.md).
