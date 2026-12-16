# Spray-hand specialty entity audit (`spray_hand`, minSkill 0.6)

Seed `farmbench-audit-sprayhand-01` · ruleset `standard` · opening scenario `one sprayer and a hired hand` · horizon 365 days. Source-only audit; runtime behavior was not re-probed (no operator authorization for a dispatcher probe).

## Verdict

- Technical support: **Partially functional**.
- Economic: spray costs, wages and drift/label penalties are priced in the intervention and community paths; profitability not inferred.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Pass |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
