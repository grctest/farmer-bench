# Stage 7 — Profit and repeatability

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Reconcile seed, spray, storage capital, spoilage, freight, and sale proceeds; test long storage, grade downgrade, sale before/after curing, and a second lot/cycle through day 365. Separate technical support from economic viability.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | root harvest/storage/sale tools registered once | — |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | root handlers | route to engine |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/market-system.ts` | Night shrink/regrade |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/market-system.ts` | two Night shrink paths confirmed |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | valid across ticks/year boundary |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | storage/lot state visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | structure/inventory valuation once |

## Positive path

A second lot stored in a later window repeats cwt-based storage; Night shrink reduces quantity and regrades stored roots; sale price reflects storage-adjusted lot value. Structure and inventory value enter NAV once through `computeDetailedNav`.

## Negative / guard path

Long storage degrades grade and value (F24-01 lacks a holding-window alert), grade downgrade reaches sale through `settledLotPriceCents`, and sale before curing uses the recorded harvest storability. Guard paths fail safely with specific codes.

## Findings

Residual F24-01 remains (see [findings-and-fixes.md](findings-and-fixes.md)). No runtime/provider proof of a profitable root-crop season is claimed; `README.md` frames the scripted driver as deterministic regression evidence, not an AI evaluation.
