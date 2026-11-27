# Tool-result truncation auditability — audit

Lens: an oversized tool read is bounded into an auditable digest and preview that preserves decision-critical fields.

**Overall verdict: FAIL — the bound envelope and digest are sound, but the conservative estimator under-counts escaped JSON characters, so a large escaped-string payload is returned unbounded.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Conservative sizing | [02-conservative-sizing.md](02-conservative-sizing.md) | FAIL (runtime-probed) |
| 3. Digest and preview | [03-digest-and-preview.md](03-digest-and-preview.md) | PASS (runtime-probed) |
| 4. Critical survival | [04-critical-survival.md](04-critical-survival.md) | PARTIAL |
| 5. Cache honesty | [05-cache-honesty.md](05-cache-honesty.md) | PASS (source-verified) |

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
