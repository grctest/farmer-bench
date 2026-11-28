# Tool-result truncation auditability — audit

Lens: an oversized tool read is bounded into an auditable digest and preview that preserves decision-critical fields.

**Verdict: FAIL — the digest/preview envelope and cache boundary are sound, but the "conservative" estimator ignores JSON escaping, so a string-heavy read is returned unbounded; the critical slice also ignores delta-nested fields.** Re-verified against current `src/` this run with a bun runtime probe; stale scope note resolved.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Conservative sizing | [02-conservative-sizing.md](02-conservative-sizing.md) | FAIL (runtime-probed) |
| 3. Digest and preview | [03-digest-and-preview.md](03-digest-and-preview.md) | PASS (source-verified) |
| 4. Critical survival | [04-critical-survival.md](04-critical-survival.md) | PARTIAL (source-verified) |
| 5. Cache honesty | [05-cache-honesty.md](05-cache-honesty.md) | PASS (source-verified) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact symbol fixes.

## Now-fixed / stale claims resolved this run

- **Resolved (TR-05 scope note):** bun is available at `/workspace/.bun/bin/bun` (v1.4.5). The estimator defect (TR-01) was reproduced with a deterministic runtime probe, replacing the prior scope-only claim.

## Design docs read

`README.md`; `lat.md/runner-internals.md#Turn transcripts` / `#Observation and result caching`; `lat.md/providers.md#Fidelity and perturbation` / `#Prompt module` / `#Session loop`; `lat.md/tools.md#Observations`; `lat.md/finance.md#Night settlement`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; `lat.md/tool-domains.md#Dry run` / `#Work-order tools`; `lat.md/scheduler.md`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — `/workspace/.bun/bin/bun` v1.4.5 deterministic pure-function probe; no live model provider invoked.
- **committed-artifact** — probe inputs/outputs reproduced in stage 2 and findings.
