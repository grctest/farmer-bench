# Stage 2 — Ranking (Variety-selection farmer)

Current-source snapshot for stage 2. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_variety_ranking with crop/cropId/crop_id, remainingGdd, frostRisk
- **Registration / availability / phase:** Crop/GDD/frost-only schema
- **Handler → engine mutation:** varieties.ts#rankVarieties#rankVarietiesCanonical maturity/cold tradeoff
- **Scheduler / Night caller:** No Night caller; read-only
- **Persisted state and invariants:** no persisted ranking decision
- **Observation / alert:** ranking result discloses tradeoff reasons
- **Ledger / NAV settlement:** no settlement at this stage
- **Exact source symbols:** tools/registry/observe.ts:1547; engine/varieties.ts#rankVarietiesCanonical

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single ranking registration.
- **Reachable:** crop prerequisite applies.
- **Executed:** handler calls rankVarieties directly.
- **Effective:** maturity/cold discounts computed; field/destination not consumed (VS-01).
- **Observable and recoverable:** ranking disclosed; enabling tool n/a for read.
- **Settled and durable:** no ledger effect.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **VS-01 [Medium]** get_variety_ranking cannot consume field stress or market destination — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — VS-01 remains open in current source. Current relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Historical stage analysis above is retained; no runtime probe was run.
