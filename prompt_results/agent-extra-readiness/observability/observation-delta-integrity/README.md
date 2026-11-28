# Observation-delta integrity — audit

Lens: `observationDelta` reports only real notice/work-order/cash changes that reconcile to `buildObservation`, traced through the public tool surface.

**Verdict: PARTIAL — delta mode is live-wired and a fixed-seed `get_observation {mode:"delta"}` reconciles cash/debt exactly to `buildObservation`; but the NAV fallback can fabricate a movement for hand-built observations, the notice count/cap asymmetry is unreconciled, and a bounded delta drops nested critical content.** All findings re-verified against current `src/` this run; one stale premise is resolved (see below).

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | PASS (source-verified + runtime-probed) |
| 2. Baseline view | [02-baseline-view.md](02-baseline-view.md) | PASS (source-verified + runtime-probed) |
| 3. State mutation | [03-state-mutation.md](03-state-mutation.md) | PASS (runtime-probed) |
| 4. After view | [04-after-view.md](04-after-view.md) | PASS (runtime-probed) |
| 5. Count reconciliation | [05-count-reconciliation.md](05-count-reconciliation.md) | PARTIAL (source-verified) |
| 6. Currency reconciliation | [06-currency-reconciliation.md](06-currency-reconciliation.md) | PARTIAL (runtime-probed; latent defect) |
| 7. No-change / new day | [07-no-change-and-new-day.md](07-no-change-and-new-day.md) | PASS (runtime-probed) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL (source-verified) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact symbol fixes. [evidence/seed1-delta-probe.md](evidence/seed1-delta-probe.md) — fixed-seed dispatcher probe.

## Now-fixed / stale claims resolved this run

- **Resolved:** the prompt's suspicion that `observationDelta` has no live caller. It is called at `src/farmbench/runner/dispatcher-transcript.ts:94` from the `get_observation` dispatcher path. A residual Low finding remains only because `mode:"delta"` is not advertised in the tool description.

## Design docs read

`README.md`; `lat.md/tools.md#Observations`; `lat.md/runner-internals.md#Observation and result caching` / `#Turn transcripts`; `lat.md/finance.md#Night settlement`; `lat.md/providers.md#Session loop` / `#Fidelity and perturbation` / `#Prompt module`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; `lat.md/tool-domains.md#Dry run` / `#Work-order tools`; `lat.md/scheduler.md`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus the remaining non-test `lat.md/*.md` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, or `.cache/**` reads).

## Evidence convention

- **source-verified**: direct read of the cited `src/` symbol and its live-caller chain in the current checkout.
- **runtime-probed**: executed with `/workspace/.bun/bin/bun` (v1.4.5), `seed=1`, through `createRun → createSession → invokeTool`. No live model provider was invoked.
- **committed-artifact**: output captured under `evidence/` in this folder.
