# Stage 3 — Recommendation (Lime-and-pH farmer)

Current-source snapshot for stage 3. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** recommend_lime (*) with field_id/fieldId, required targetPh, optional bufferPh; variable_rate_apply redirect
- **Registration / availability / phase:** targetPh finite positive; bufferPh optional; no completed-test binding (LP-03)
- **Handler → engine mutation:** w3-read-tools.ts#recommend_lime → soil-variable-rate.ts#limeRecommendationsByZone#limeRecommendationTonsPerAcre; observability-variable-rate.ts#variableRateApply redirects lime
- **Scheduler / Night caller:** No Night dependency; read-only
- **Persisted state and invariants:** no persisted recommendation; caller target/buffer used directly
- **Observation / alert:** per-zone t/ac output; VRA emits UNSUPPORTED_PRODUCT for lime (LP-02)
- **Ledger / NAV settlement:** no settlement at recommendation stage
- **Exact source symbols:** tools/registry/w3-read-tools.ts#recommend_lime; engine/soil-variable-rate.ts#limeRecommendationsByZone; tools/registry/observability-variable-rate.ts#variableRateApply

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single recommend_lime and VRA registrations.
- **Reachable:** field prerequisite applies.
- **Executed:** handler computes per-zone recommendation; no mutation.
- **Effective:** field-pH fallback allows ungated target claims (LP-03).
- **Observable and recoverable:** VRA redirect names apply_lime; no stand/test evidence.
- **Settled and durable:** no ledger effect.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **LP-02 [Medium]** variable_rate_apply rejects lime while recommendations emit per-zone lime — see findings-and-fixes.md.
- **LP-03 [Medium]** Caller-authored target/buffer pH and rates are not bound to a completed soil test — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — LP-02, LP-03 remain open in current source. Current relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
