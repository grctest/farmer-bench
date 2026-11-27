# Four-phase clock — audit

Lens: a crop year advances exactly 1460 ticks in canonical system order, with every phase commit surviving day advance and multi-day sleep.

**Overall verdict: PASS with caveats — the 1460-tick base, canonical order and phase-by-phase sleep commits are live; the comparability check is opt-in and the phase count is mirrored rather than derived.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Tick base | [02-tick-base.md](02-tick-base.md) | PASS (runtime-probed) |
| 3. Phase windows | [03-phase-windows.md](03-phase-windows.md) | PARTIAL |
| 4. Canonical order | [04-canonical-order.md](04-canonical-order.md) | PASS (source-verified) |
| 5. Phase commit | [05-phase-commit.md](05-phase-commit.md) | PASS (source-verified) |
| 6. Multi-day sleep | [06-multi-day-sleep.md](06-multi-day-sleep.md) | PASS (source-verified) |
| 7. Comparability | [07-comparability.md](07-comparability.md) | PARTIAL |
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
