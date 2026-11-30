# Stage 4 — Planting settlement (Seedbed and plant-population farmer)

Current-source snapshot for stage 4. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** plant_field with machine_id/machineId and operator/operatorId/operator_id to activate
- **Registration / availability / phase:** Proposed/queued/active/reserved states; seed charged only on bound order
- **Handler → engine mutation:** createPlantingWorkOrder → maybeActivateCropWorkOrder/bindRunnableCropWorkOrder → activateOperationWorkOrder → applyCropWorkOrderCompletion → createCropStand
- **Scheduler / Night caller:** scheduler binds and completes orders; Night resume paths enforced
- **Persisted state and invariants:** stand created with effect fields; inventory/cash post once
- **Observation / alert:** work-order status and enabling tools disclosed; zone fanout live
- **Ledger / NAV settlement:** seed/work-order settlement posts once
- **Exact source symbols:** tools/registry-work-order-planting.ts#createPlantingWorkOrder; tools/registry-work-orders.ts#maybeActivateCropWorkOrder; tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder; engine/crop-completion.ts#applyCropWorkOrderCompletion

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single planting work-order creator with aliases.
- **Reachable:** machine/operator binding prerequisites apply.
- **Executed:** activation and zone fanout call real engines.
- **Effective:** effect fields survive scheduling; no parity invariant (SP-04).
- **Observable and recoverable:** queued status names activation tool.
- **Settled and durable:** inventory/cash post once; invariants survive tick.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **SP-04 [Low]** No invariant asserts plant-effect parity across zone fanout — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SP-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
