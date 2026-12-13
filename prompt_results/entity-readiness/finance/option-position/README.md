# Option position - individual-entity audit (fresh run)

Entity: `option position` - a listed call/put position (long or short) with
premium, strike, expiry series, margin and nightly mark. Prompt:
`prompts/plan-prompt/finance-04-option-position.md`.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partial** - opening validates contract/strike/quantity/
  expiry/id, posts premium and short margin once, the Night mark and short
  margin calls run, expired positions auto-settle, and caller marks are ignored.
  Open positions are marked in state but not in NAV, and there is no sell-to-close
  path, so a long option's time value cannot be realised.
- Economic result: **Not established** - no fixed-seed 365-day run was executed
  (source-only audit; runtime not re-probed).

## Persona record

| Item | Value |
| --- | --- |
| Seed | `audit-op-1` (framing only; no run) |
| Ruleset | `standard` |
| Opening scenario | default opening (40-acre lease, 5,000,000c operating line) |
| Horizon | 365 days |

## Stage index

| # | Stage | Document | Verdict |
| --- | --- | --- | --- |
| 1 | Identity and terms | [stage-01-identity-terms.md](stage-01-identity-terms.md) | Pass |
| 2 | Opening and eligibility | [stage-02-opening-eligibility.md](stage-02-opening-eligibility.md) | Pass |
| 3 | Pricing and settlement math | [stage-03-pricing-settlement.md](stage-03-pricing-settlement.md) | Partial |
| 4 | Nightly life and deadlines | [stage-04-nightly-life-deadlines.md](stage-04-nightly-life-deadlines.md) | Pass |
| 5 | Cross-instrument gates | [stage-05-cross-instrument-gates.md](stage-05-cross-instrument-gates.md) | Pass |
| 6 | Reputation and standing | [stage-06-reputation-standing.md](stage-06-reputation-standing.md) | Pass |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Pass |
| 8 | Failure modes and recovery | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) | Partial |
| 9 | Profit, invariants and repeatability | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
2 Medium, 1 Low. Method: [verification.md](verification.md).
