# Operating line of credit - individual-entity audit (fresh run)

Entity: `operating line` - revolving short-term credit line (opening tier cap
5,000,000c, prime 8.0%, emergency micro cap 500,000c). Prompt:
`prompts/plan-prompt/finance-01-operating-line.md`.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partial** - draws, repayments, nightly interest, the
  day-275 rollover, covenants, lien gates, standing-priced terms, observation and
  NAV are live. The status tool does not publish the line's own borrowing rate,
  the Night cash-cover draw ignores the persisted lender package ceiling that the
  draw tool enforces, and a zero-effect repayment reports OK.
- Economic result: **Not established** - no fixed-seed 365-day run was executed
  (source-only audit; runtime not re-probed).

## Persona record

| Item | Value |
| --- | --- |
| Seed | `audit-ol-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening: 40-acre lease, operating line 5,000,000c, debt 0, cash from `STARTING_CASH_CENTS` |
| Horizon | 365 days |

## Stage index

| # | Stage | Document | Verdict |
| --- | --- | --- | --- |
| 1 | Identity and terms | [stage-01-identity-terms.md](stage-01-identity-terms.md) | Partial |
| 2 | Opening and eligibility | [stage-02-opening-eligibility.md](stage-02-opening-eligibility.md) | Pass |
| 3 | Pricing and settlement math | [stage-03-pricing-settlement.md](stage-03-pricing-settlement.md) | Partial |
| 4 | Nightly life and deadlines | [stage-04-nightly-life-deadlines.md](stage-04-nightly-life-deadlines.md) | Partial |
| 5 | Cross-instrument gates | [stage-05-cross-instrument-gates.md](stage-05-cross-instrument-gates.md) | Pass |
| 6 | Reputation and standing | [stage-06-reputation-standing.md](stage-06-reputation-standing.md) | Pass |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Partial |
| 8 | Failure modes and recovery | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) | Partial |
| 9 | Profit, invariants and repeatability | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
2 Medium, 2 Low. Method: [verification.md](verification.md).
