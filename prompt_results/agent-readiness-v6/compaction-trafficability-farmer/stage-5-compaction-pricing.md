# Stage 5 — Compaction pricing (Compaction and trafficability farmer)

Current-source snapshot for stage 5. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** compactionUplift from implement weight/tyre pressure/traffic lane/wetness; compactionYieldFactor into quality
- **Registration / availability / phase:** State increment and yield drag, not a price
- **Handler → engine mutation:** soil-grading.ts#compactionUplift#compactionYieldFactor#soilGradingQualityFactor via crop-completion.ts#applyCropWorkOrderCompletion
- **Scheduler / Night caller:** field operation completion updates compaction Nightly
- **Persisted state and invariants:** compaction persisted on field; quality/yield factor consumed
- **Observation / alert:** field status discloses compaction; no private price invented
- **Ledger / NAV settlement:** any cost comes from operation/fuel/wear settlement only
- **Exact source symbols:** engine/soil-grading.ts#compactionUplift#compactionYieldFactor#soilGradingQualityFactor

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** helper state field, not a tool (source-verified).
- **Reachable:** field operation inputs reach it.
- **Executed:** live caller at operation completion.
- **Effective:** compaction changes soil state and yield quality.
- **Observable and recoverable:** compaction observable via field status.
- **Settled and durable:** cost settles with the work order.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
