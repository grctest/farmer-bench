# Capacity binding — audit

Lens: every field order binds real slots or queues without spending seed early.

**Overall verdict: PASS with caveats — planting creation is seed-neutral until a slot is bound, but the machine-slot floor can fabricate a slot and a published crew helper is dead.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Resource derivation | [02-resource-derivation.md](02-resource-derivation.md) | PARTIAL |
| 3. Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | PASS (source-verified) |
| 4. Order creation | [04-order-creation.md](04-order-creation.md) | PASS (source-verified) |
| 5. Activation gate | [05-activation-gate.md](05-activation-gate.md) | PASS (source-verified) |
| 6. Queue path | [06-queue-path.md](06-queue-path.md) | PASS (source-verified) |
| 7. Bound path | [07-bound-path.md](07-bound-path.md) | PASS (source-verified) |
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
