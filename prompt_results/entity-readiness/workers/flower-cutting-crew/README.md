# Flower cutting crew entity audit (`flower_cutter` specialty / cut_flowers harvest)

Seed `farmbench-audit-flower-crew-01` · ruleset `standard` · opening scenario `flower field with one hired hand` · horizon 365 days. Source-only audit; runtime behavior was not re-probed (no operator authorization for a dispatcher probe).

## Verdict

- Technical support: **Not functional (the live harvest path does not bind the cutter specialty)**.
- Economic: per-cut hours and pay are posted, but the crew that earns them is not gated by the cutter specialty, so the labour economics are attached to an unreachable qualification.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Fail |
| 3 Executed | [03-executed.md](03-executed.md) | Pass |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
