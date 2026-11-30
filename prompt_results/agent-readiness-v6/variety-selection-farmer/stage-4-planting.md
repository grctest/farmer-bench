# Stage 4 — Planting (Variety-selection farmer)

Current-source snapshot for stage 4. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** plant_field (*, mutation blocked at Night) with field_id/fieldId, crop/cropId, seed_units/seedUnits, variety/varietyId, seedLotId/seed_lot_id
- **Registration / availability / phase:** Machine+operator required to activate; no auto-bind
- **Handler → engine mutation:** field-work.ts#plant_field → registry-work-order-planting.ts#createPlantingWorkOrder → maybeActivateCropWorkOrder/bindRunnableCropWorkOrder → crop-completion.ts#applyCropWorkOrderCompletion
- **Scheduler / Night caller:** scheduler binds queued orders and debits seed on completion
- **Persisted state and invariants:** stand creation and variety effect persisted; seed charged only on bound order
- **Observation / alert:** work-order status and enabling tool for unbound orders
- **Ledger / NAV settlement:** seed cost and work-order settlement post once
- **Exact source symbols:** tools/registry/field-work.ts#fieldWorkToolEntries; tools/registry-work-order-planting.ts#createPlantingWorkOrder; engine/crop-completion.ts#applyCropWorkOrderCompletion

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single planting registration with required alternatives/aliases.
- **Reachable:** field/crop/seed prerequisites apply.
- **Executed:** handler creates work order; queue/activation real.
- **Effective:** class-scaled yield and variety identity persist (VS-02 no auto-bind).
- **Observable and recoverable:** queued status names activation tool.
- **Settled and durable:** inventory/cash post once; invariants survive tick.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **VS-02 [Medium]** Planting activation requires both machine_id and operator with no auto-bind fallback — see findings-and-fixes.md.
- **VS-03 [Low]** Seed units vs inventory units normalized only at completion — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — VS-02, VS-03 remain open in current source. Current relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Historical stage analysis above is retained; no runtime probe was run.
