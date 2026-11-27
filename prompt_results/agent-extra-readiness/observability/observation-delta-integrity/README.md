# Observation-delta integrity — audit

Lens: `observationDelta` reports only real notice/work-order/cash changes that reconcile to `buildObservation`, traced through the public tool surface.

**Overall verdict: PARTIAL — delta mode is live-wired and basic deltas reconcile, but the NAV fallback can fabricate a movement, the notice count/cap asymmetry is unreconciled, and critical content inside a bounded delta is not protected.**

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | PASS (source-verified) |
| 2. Baseline view | [02-baseline-view.md](02-baseline-view.md) | PASS (source-verified) |
| 3. State mutation | [03-state-mutation.md](03-state-mutation.md) | PASS (source-verified) |
| 4. After view | [04-after-view.md](04-after-view.md) | PASS (source-verified) |
| 5. Count reconciliation | [05-count-reconciliation.md](05-count-reconciliation.md) | PARTIAL |
| 6. Currency reconciliation | [06-currency-reconciliation.md](06-currency-reconciliation.md) | FAIL (latent) |
| 7. No-change / new day | [07-no-change-and-new-day.md](07-no-change-and-new-day.md) | PASS (runtime-probed) |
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
