# Stage 6 — Cash-crop interplay (Intercrop-grazing farmer)

Current-source snapshot for stage 6. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** intercropFactor into createAgronomySystem; termination N/residue into soil/yield/quality; cerealRyeImmobilizationPenaltyLbAc; applyCropNutrientUptake
- **Registration / availability / phase:** Competition window ends at implemented age; credit paths distinct
- **Handler → engine mutation:** intercropping.ts#intercropFactor → agronomy.ts#createAgronomySystem; soil.ts#coverCropNitrogenCredit; nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc; crop-nutrients.ts#applyCropNutrientUptake
- **Scheduler / Night caller:** Night crop passes apply competition and nutrient uptake
- **Persisted state and invariants:** soil N/residue and crop stand state persisted
- **Observation / alert:** field status discloses soil N/residue; no caller credit accepted
- **Ledger / NAV settlement:** yield/quality priced at harvest from persisted state
- **Exact source symbols:** engine/intercropping.ts#intercropFactor; engine/agronomy.ts#createAgronomySystem; engine/soil.ts#coverCropNitrogenCredit; engine/crop-nutrients.ts#applyCropNutrientUptake

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** helpers, not standalone tools (source-verified).
- **Reachable:** field/crop prerequisites apply.
- **Executed:** agronomy/nutrient callers live.
- **Effective:** competition and N/residue change persisted soil/yield.
- **Observable and recoverable:** field status discloses effects.
- **Settled and durable:** settlement uses persisted yield/quality.
- **Repeatable and economical:** credit mismatch on rye (L-60-4); no season run.

## Findings touching this stage

- **C-60-1 [Critical]** direct companion termination is unreachable behind a work-order prerequisite — see findings-and-fixes.md.
- **L-60-4 [Low]** companion rye termination bypasses immobilization advice — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — C-60-1, L-60-4 remain open in current source. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
