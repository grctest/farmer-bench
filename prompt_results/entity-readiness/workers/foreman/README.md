# Foreman entity audit (`foreman` role)

Seed `farmbench-audit-foreman-01` · ruleset `standard` · opening: home place with one hired hand promoted to foreman · horizon 365 days.
Source-only audit; no runtime probe (no operator authorization).

## Verdict

- Technical support: **Partially functional**.
- Economic: foreman wages/payroll are priced; review-throughput value is not established without a run.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Pass with caveat |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass with caveat |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable (no runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
