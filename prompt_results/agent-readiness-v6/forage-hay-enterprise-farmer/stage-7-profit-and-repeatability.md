# Stage 7 — Profit and repeatability

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Reconcile seed, mow/rake/bale, storage, tests, spoilage, feed use, and sale proceeds; repeat a cutting cycle and test rain damage, blocked baling, depleted lots, and year-boundary storage. Separate technical support from economic viability.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `manage_forage`/`sell_forage` registered once each | — |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | forage/market handlers | route to engine |
| Engine mutation | `src/farmbench/engine/forage.ts#advanceForageNight`, `#applyForageWorkOrderCompletion` | repeatable cycles with bounded records |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night progression |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | valid across years |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/observe.ts#buildObservation` | alerts and status visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync` | stored hay value once |

## Positive path

A second cutting/baling cycle in a later window repeats the seam; Night spoilage and lab resolution apply to new lots; stored hay value enters NAV once via `detailedNavSync`. Rain-damaged windrows lower quality before baling, so sale value reflects weather truth.

## Negative / guard path

Blocked baling, depleted lots, and lien holds fail safely with specific codes. Eligibility discovery limitation (F23-01) friction remains but does not corrupt state.

## Findings

Residual F23-01 remains (see [findings-and-fixes.md](findings-and-fixes.md)). No runtime/provider proof of a profitable hay season is claimed; `README.md` frames the scripted driver as deterministic regression evidence, not an AI evaluation.
