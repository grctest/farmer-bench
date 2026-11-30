# Stage 3 — Grazing (Intercrop-grazing farmer)

Current-source snapshot for stage 3. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** graze_cover_crop (M/A/E) with fieldId/field_id, herdId/herd_id, integer days 1-30
- **Registration / availability / phase:** Existing herd and ruminant species required; 21-day rest/residual
- **Handler → engine mutation:** registry/intercropping.ts#graze_cover_crop → intercropping.ts#grazeCoverCrop → grazing.ts#checkRotation#grazePaddock#restPaddockGrowth
- **Scheduler / Night caller:** Night rest growth and parasite decay; companion adapter
- **Persisted state and invariants:** grazing history/rest/forage/feed reserve/manure N persisted
- **Observation / alert:** status discloses rest and parasite load
- **Ledger / NAV settlement:** labour cost and feed-reserve/manure value settled from state
- **Exact source symbols:** engine/grazing.ts#checkRotation#grazePaddock#restPaddockGrowth; engine/intercropping.ts#grazeCoverCrop#coverPaddockFor

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single grazing registration with aliases.
- **Reachable:** herd/field prerequisites apply.
- **Executed:** handler mutates field/herd seams.
- **Effective:** rest/residual/feed/manure change persisted state; regrowth ignores rain/N (M-60-2).
- **Observable and recoverable:** rest and parasite load observable.
- **Settled and durable:** feed/manure value from persisted quantities.
- **Repeatable and economical:** repeat cycles; overgrazing fails safely; no season run.

## Findings touching this stage

- **M-60-2 [Medium]** 21-day companion regrowth ignores live rain and soil N — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-60-2 remains open in current source. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
