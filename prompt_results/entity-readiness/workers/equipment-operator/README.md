# Equipment-operator entity audit (`operator` role)

Audit label `farmbench-audit-operator-02` · ruleset `standard` · opening: canonical standard opening (home place, no hands) · horizon 365 days / 1,460 ticks · four-phase clock (M/A/E interactive, Night settlement).

**Evidence posture:** source-only audit. No `bun test`, no check chain, no live provider and no fixed-seed dispatcher probe were run (operator forbids runtime work). Static source evidence is seed-independent; the audit label is a continuity marker, not a runtime seed. No claim of runtime success is made. Evidence classes used below: **source-verified** (current file/symbol read), **committed-artifact** (checked-in docs/JSON), **historical** (prior report used only as a lead), **runtime-probed** (none).

## Overall verdict

- **Technical support: Partially functional.** The `operator` entity is hired by default, validated, certified, dispatched, fatigue/pay settled and observed end to end in current source; two binding-path gate inconsistencies and several observability/naming drifts remain (see findings).
- **Economic result (separate):** wage band (machinery 1800–3200¢/hr), 1.5× overtime, payroll deadline penalty, workers-comp premium/claims and no-show/injury losses are all priced from state and posted once. **Profitability is not inferred** — neither a scripted reference nor a single seed was run.

## Stage results

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass (with catalog-key drift) |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass with caveat |
| 3 Executed | [03-executed.md](03-executed.md) | Partial |
| 4 Effective | [04-effective.md](04-effective.md) | Pass |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable (no runtime) |

## Findings

[findings-and-fixes.md](findings-and-fixes.md) — 7 findings: 2 High, 2 Medium, 3 Low. [verification.md](verification.md) records method, evidence classes, prior-caveat re-check and what was not run.
