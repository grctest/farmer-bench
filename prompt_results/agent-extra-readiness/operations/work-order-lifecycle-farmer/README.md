# Work-order lifecycle — audit

Lens: work-order status transitions are legal and terminal orders cannot be rebound; refusals must be domain errors, not harness faults.

**Overall verdict: PARTIAL — the ALLOWED transition table makes terminal orders immutable, but pause/cancel tools let a `TypeError` escape as `HARNESS_ERROR` instead of a clean domain rejection.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Status vocabulary | [02-status-vocabulary.md](02-status-vocabulary.md) | PASS (source-verified) |
| 3. Operation vocabulary | [03-operation-vocabulary.md](03-operation-vocabulary.md) | PARTIAL |
| 4. Legal transitions | [04-legal-transitions.md](04-legal-transitions.md) | PASS (source-verified) |
| 5. Illegal transitions | [05-illegal-transitions.md](05-illegal-transitions.md) | FAIL |
| 6. Terminal rebinding | [06-terminal-rebinding.md](06-terminal-rebinding.md) | PARTIAL |
| 7. Completion | [07-completion.md](07-completion.md) | PASS (source-verified) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Design docs read

- `README.md` (project root)
- `lat.md/tools.md#Observations`
- `lat.md/runner-internals.md#Observation and result caching`
- `lat.md/runner-internals.md#Turn transcripts`
- `lat.md/finance.md#Night settlement`
- `lat.md/providers.md#Session loop` / `#Fidelity and perturbation` / `#Prompt module`
- `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`
- `lat.md/core-primitives.md#Calendar`
- `lat.md/architecture.md#Rulesets and comparability`
- `lat.md/tool-domains.md#Dry run` / `#Work-order tools`
- `lat.md/scheduler.md` (Work orders, Capacity, Scheduling loop, Coverage and zones)
- `lat.md/spatial-internals.md#Cell addressing and hashing`
- plus the remaining non-test `lat.md/*.md` docs (no `plans/`, `deferred/`, `lat.md/tests/**` or `.cache/**` reads)

## Evidence convention

- Every finding cites an exact `file:line` / symbol with its live-caller chain (**source-verified**) or a deterministic in-process probe result (**runtime-probed**).
- Stale audit claims are recorded as findings rather than silently repeated.
