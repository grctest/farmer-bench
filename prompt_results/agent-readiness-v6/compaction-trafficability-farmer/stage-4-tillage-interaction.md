# Stage 4 — Tillage interaction (Compaction and trafficability farmer)

Current-source snapshot for stage 4. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** set_tillage_system (M/A/E), start_work_order operation=till (M/A/E), activate_work_order
- **Registration / availability / phase:** No invented till_field tool; policy and work-order path
- **Handler → engine mutation:** tillage-policy.ts#TILLAGE_POLICIES#tillagePolicyFor → crop-operations.ts#applyFieldOperationCompletion via registry-work-orders.ts#createOperationWorkOrder and runScheduler
- **Scheduler / Night caller:** scheduler completes till work and settles residue/fuel/compaction
- **Persisted state and invariants:** residue/compaction/fuel effects persisted once
- **Observation / alert:** work-order status and enabling tools disclosed
- **Ledger / NAV settlement:** fuel/wear and residue effects settle once
- **Exact source symbols:** engine/tillage-policy.ts#tillagePolicyFor; engine/crop-operations.ts#applyFieldOperationCompletion

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single tillage/work-order registrations.
- **Reachable:** machine/operator prerequisites apply.
- **Executed:** handler creates work order; scheduler settles once.
- **Effective:** no-till refusal and compaction relief state-derived.
- **Observable and recoverable:** rejection codes and enabling tools disclosed.
- **Settled and durable:** effects post once; invariants survive tick.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
