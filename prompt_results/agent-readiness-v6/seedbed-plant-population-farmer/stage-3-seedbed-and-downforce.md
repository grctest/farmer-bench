# Stage 3 — Seedbed and downforce (Seedbed and plant-population farmer)

Current-source snapshot for stage 3. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** plant_field args planterDepthIn/planterDepth, downForcePsi/down_force_psi/downForce, seedPlateId, meterSetting, tenderCleanoutVerified, implementWeightKg, tyrePressureKpa
- **Registration / availability / phase:** No separate seedbed-prep tool; mismatch warnings only
- **Handler → engine mutation:** crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor consume depth/population/downforce/saturation
- **Scheduler / Night caller:** establishment applied at work-order completion
- **Persisted state and invariants:** establishment factors persisted on stand
- **Observation / alert:** plate/meter/cleanout warnings returned in result (SP-02)
- **Ledger / NAV settlement:** no direct cost beyond seed/operation settlement
- **Exact source symbols:** engine/crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor; tools/registry-work-order-planting.ts (:275-292)

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single planting registration admitting all aliases.
- **Reachable:** field/seed prerequisites apply.
- **Executed:** handler builds effect data; warnings do not refuse (SP-02).
- **Effective:** depth/downforce/saturation change establishment.
- **Observable and recoverable:** warnings surfaced; no hard gate.
- **Settled and durable:** costs settle with the work order.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **SP-02 [Medium]** Plate/meter mismatch and cleanout claims are warnings, not enforced gates — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SP-02 remains open in current source. Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
