# Night mutation gate — audit

Lens: Night blocks mutations while reads, dry runs and phase advance survive; aliases and batches cannot slip past the gate.

**Overall verdict: PARTIAL — the dispatcher gate is live and batch/alias paths re-enter it, but dry-run previews of mutation tools are blocked at Night, contradicting the docs.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Read survival | [02-read-survival.md](02-read-survival.md) | PASS (source-verified) |
| 3. Dry-run survival | [03-dry-run-survival.md](03-dry-run-survival.md) | FAIL (source-verified) |
| 4. Phase advance | [04-phase-advance.md](04-phase-advance.md) | PASS (source-verified) |
| 5. Mutation block | [05-mutation-block.md](05-mutation-block.md) | PASS (source-verified) |
| 6. Alias probe | [06-alias-probe.md](06-alias-probe.md) | PASS (source-verified) |
| 7. Batch probe | [07-batch-probe.md](07-batch-probe.md) | PASS (source-verified) |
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
