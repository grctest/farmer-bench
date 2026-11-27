# Prompt-budget truncation — audit

Lens: final prompt-window trimming preserves decision-critical alerts, deadlines and enabling tools, and reports what was cut.

**Overall verdict: PARTIAL — deadlines and enabling tools are actively protected, but window discovery can silently degrade, floor truncation keeps only the first five deadlines, and `trimmedSections` never reaches `transcript.json`.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | PASS (source-verified) |
| 2. Window discovery | [02-window-discovery.md](02-window-discovery.md) | PARTIAL |
| 3. Prompt assembly | [03-prompt-assembly.md](03-prompt-assembly.md) | PASS (source-verified) |
| 4. Overflow detection | [04-overflow-detection.md](04-overflow-detection.md) | PASS (source-verified) |
| 5. Trim steps | [05-trim-steps.md](05-trim-steps.md) | PASS (source-verified) |
| 6. Deadline survival | [06-deadline-survival.md](06-deadline-survival.md) | PARTIAL |
| 7. Enabling-tool survival | [07-enabling-tool-survival.md](07-enabling-tool-survival.md) | PASS (source-verified) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | FAIL |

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
