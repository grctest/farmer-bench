# Sorting and rasterization — audit

Lens: deterministic order sorting, preemption, and the two coverage-mask caps work as documented and are observable to the agent.

**Overall verdict: PARTIAL — sorting, preemption, the cell cap and invariants are live and runtime-confirmed; the 512-run fallback appears unreachable and the cap evidence is only indirectly agent-visible.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Sort | [02-sort.md](02-sort.md) | PASS (runtime-probed) |
| 3. Preemption | [03-preemption.md](03-preemption.md) | PASS (runtime-probed) |
| 4. Rasterization | [04-rasterization.md](04-rasterization.md) | PASS (runtime-probed) |
| 5. Run cap | [05-run-cap.md](05-run-cap.md) | FAIL (runtime-probed) |
| 6. Cell cap | [06-cell-cap.md](06-cell-cap.md) | PASS (runtime-probed) |
| 7. Invariants | [07-invariants.md](07-invariants.md) | PASS (runtime-probed) |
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
