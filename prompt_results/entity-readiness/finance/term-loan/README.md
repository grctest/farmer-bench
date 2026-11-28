# Entity readiness — `term loan`
**Overall verdict: Partially functional.** Technical support: the core instrument loop is source-verified present with the findings below. Economic viability: not evidenced by a per-entity fixed-seed path.
Fixed persona — seed 1, ruleset `standard`, default catalog opening scenario, horizon 365 days / 4 phases per day. No fixed-seed public-dispatcher probe was authorized; runtime behavior is not re-probed.
## Evidence classes used here

- **source-verified** — direct read of current `src/` at audit time; proves presence, wiring and arithmetic, not runtime success.
- **committed-artifact** — a dated committed file; evidence of what was generated, not of today's behavior.
- **runtime-probed** — a fixed-seed public-dispatcher run; none were authorized here.
- **historical** — prior report content; cannot establish current status.
## Scope guardrails

Only the `term loan` instrument and its cash flows are in scope. Farms, crops and buyers are examined only where an instrument action directly depends on them. `scoreEventResponse` is advisory with no scored effect and is not treated as a payout.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| TL-01 | Medium | Caller-forged filing flags in `get_credit_status` |
| TL-02 | Medium | Reputation terms multiplier not wired to term pricing |
| TL-03 | Medium | Fractional amounts on shared finance surface misclassified |
| TL-04 | Medium | Disbursement can land beyond the scored year |
| TL-05 | Medium | Entity economics not evidenced |
| TL-06 | Low | Refinance bypasses duplicate guard and capitalizes fee without cash leg |

## Now-fixed items

No stale finding in this pack was verified as fixed in current source: TL-01 through TL-06 remain open (see findings-and-fixes.md).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Identity and terms](stage-01-identity-and-terms.md) | Partially functional | TL-01 |
| 2 | [Opening and eligibility](stage-02-opening-and-eligibility.md) | Partially functional | TL-06, TL-04 |
| 3 | [Pricing and settlement math](stage-03-pricing-and-settlement-math.md) | Partially functional | TL-03, TL-06 |
| 4 | [Nightly life and deadlines](stage-04-nightly-life-and-deadlines.md) | Partially functional | TL-04 |
| 5 | [Cross-instrument gates](stage-05-cross-instrument-gates.md) | Functionally supported in source | none |
| 6 | [Reputation and standing](stage-06-reputation-and-standing.md) | Partially functional | TL-02 |
| 7 | [Observation and alerts](stage-07-observation-and-alerts.md) | Partially functional | TL-01 |
| 8 | [Failure modes and recovery](stage-08-failure-modes-and-recovery.md) | Partially functional | TL-03, TL-04, TL-06 |
| 9 | [Profit, invariants and repeatability](stage-09-profit-invariants-and-repeatability.md) | Partially functional | TL-05 |

## Artifacts

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
