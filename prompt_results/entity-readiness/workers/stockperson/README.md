# Stockperson specialty entity audit (`stockperson`, minSkill 0.5)

Seed `farmbench-audit-stockperson-01` · ruleset `standard` · opening scenario `cow-calf herd with one livestock hand` · horizon 365 days. Source-only audit; runtime behavior was not re-probed (no operator authorization for a dispatcher probe).

## Verdict

- Technical support: **Partially functional**.
- Economic: no separate stockperson band; wages come from the underlying role, treatment costs and avoided losses are priced in the herd systems - profitability not inferred.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Pass |
| 4 Effective | [04-effective.md](04-effective.md) | Pass |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
