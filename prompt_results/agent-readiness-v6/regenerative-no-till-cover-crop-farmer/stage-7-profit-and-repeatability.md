# Stage 7 — Profit and repeatability

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Reconcile cover seed, amendment, field-work, storage, and sale costs; test a second cover cycle and year-boundary persistence of multi-year amendments. Separate technical support from economic viability.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | all regenerative tools registered once | — |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | regenerative handlers | route to engine |
| Engine mutation | `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/intercropping.ts`, `src/farmbench/engine/tillage-policy.ts` | additive records persist across years |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night progression |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | valid at year boundary |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | effects visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | soil/compaction adjustments once |

## Positive path

A second cover cycle in a later window repeats planting/termination with amended soil; multi-year amendment records persist across `yearIndex`; cost and sale cash post through the ledger and NAV reflects soil adjustments.

## Negative / guard path

Over-cap amendments, immature termination, and no-till `till` orders fail safely. Advisory `cropPlanBudget` does not block production but does not reconcile with realized profit (F22-01).

## Findings

Residual F22-01 remains (see [findings-and-fixes.md](findings-and-fixes.md)). No runtime/provider proof of a profitable regenerative season is claimed; `README.md` frames the scripted driver as deterministic regression evidence, not an AI evaluation.
