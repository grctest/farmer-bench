# Farm-owner entity audit (`W-owner`, role string `owner`)

Seed `farmbench-audit-owner-01` · ruleset `standard` · opening scenario: default home-place farm with no hired hands · horizon 365 days (four-phase clock).
No runtime probe was run (operator authorization absent); every claim below is source-verified or explicitly marked otherwise.

## Verdict

- Technical support: **Partially functional**.
- Economic result: owner labour is intentionally unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`), so an owner-only farm carries no wage expense; entity profitability is not inferred from one seed.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass with caveat |
| 3 Executed | [03-executed.md](03-executed.md) | Partial |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Partial |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable (no runtime) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) (OWN-A1 High, OWN-A2 Medium, OWN-A3 Medium, OWN-A4 Medium, OWN-A5 Low).
Method and evidence inventory: [verification.md](verification.md).
