# Stage 6 — Stand value (Seedbed and plant-population farmer)

Current-source snapshot for stage 6. Verdict: **Not verifiable**.

## Public surface and exact trace

- **Public tool/action:** growingCropValueCents, computeNav, get_field_status
- **Registration / availability / phase:** Read-only; queued orders not valued as completed stands
- **Handler → engine mutation:** crop-valuation.ts#growingCropValueCents → scoring.ts#computeNav
- **Scheduler / Night caller:** Night settlement refreshes NAV
- **Persisted state and invariants:** stand population/quality/establishment persisted
- **Observation / alert:** field status discloses stand/value; thin stand value from persisted population
- **Ledger / NAV settlement:** NAV includes growing stand once
- **Exact source symbols:** engine/crop-valuation.ts#growingCropValueCents; engine/scoring.ts#computeNav

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single valuation/read surfaces.
- **Reachable:** opening fields expose reads.
- **Executed:** no mutation at this stage.
- **Effective:** thin-stand value from persisted stand; no phantom queued value.
- **Observable and recoverable:** readouts disclose stand value.
- **Settled and durable:** NAV durable across phase/year (committed-artifact).
- **Repeatable and economical:** no fixed-seed persona run; economic viability not demonstrated.

## Findings touching this stage

- **SP-01 [Medium]** Target population is advisory and not observable as an achieved value — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — SP-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
