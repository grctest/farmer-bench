# Stage 1 — Orientation (Variety-selection farmer)

Current-source snapshot for stage 1. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_field_status (*), get_variety_ranking (*), get_market_offers (*)
- **Registration / availability / phase:** Read-only observe domain; ranking takes no field/destination
- **Handler → engine mutation:** observe.ts#get_variety_ranking → varieties.ts#rankVarieties; get_market_offers separate
- **Scheduler / Night caller:** No Night dependency for reads
- **Persisted state and invariants:** field soil/history and catalog variety ratings persisted
- **Observation / alert:** field status and ranking/market reads disclosed separately
- **Ledger / NAV settlement:** no mutation
- **Exact source symbols:** tools/registry/observe.ts#observeToolEntries; engine/varieties.ts#rankVarieties

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single observe registrations.
- **Reachable:** opening fields and observe domain expose reads.
- **Executed:** dispatcher routes to real read handlers.
- **Effective:** field stress visible only via get_field_status, not ranking (VS-01).
- **Observable and recoverable:** market prices via separate get_market_offers.
- **Settled and durable:** no cash movement.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- **VS-01 [Medium]** get_variety_ranking cannot consume field stress or market destination — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — VS-01 remains open in current source. Current relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Historical stage analysis above is retained; no runtime probe was run.
