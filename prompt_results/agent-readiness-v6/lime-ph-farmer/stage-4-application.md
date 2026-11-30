# Stage 4 — Application (Lime-and-pH farmer)

Current-source snapshot for stage 4. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** order_input (M/A/E) lime, apply_lime (M/A/E) with field_id/fieldId, tonsPerAcre/rateTonsPerAcre/rate_t_ac/tons_per_acre, zoneId/zones, spreaderId
- **Registration / availability / phase:** Inventory reservation, queueing, spreader capability
- **Handler → engine mutation:** field-work.ts#apply_lime → registry-work-order-lime.ts#createLimeWorkOrder → maybeActivateCropWorkOrder/bindRunnableCropWorkOrder → crop-completion.ts#applyCropWorkOrderCompletion → crop-operations.ts#applyLimeWorkOrder → soil.ts#applyLime
- **Scheduler / Night caller:** scheduler promotes queued orders; Night applies queued lime
- **Persisted state and invariants:** soil pH mutated once; class ceiling separate from phQualityFactor
- **Observation / alert:** work-order status and enabling tools disclosed
- **Ledger / NAV settlement:** inventory debit and work-order cost post once
- **Exact source symbols:** tools/registry-work-order-lime.ts#createLimeWorkOrder; engine/crop-operations.ts#applyLimeWorkOrder; engine/crop-completion.ts#applyCropWorkOrderCompletion

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single apply_lime registration with rate aliases.
- **Reachable:** inventory/spreader prerequisites apply.
- **Executed:** handler creates and activates work order; soil mutation real.
- **Effective:** pH changes persisted soil and production.
- **Observable and recoverable:** queued status names activation tool; rate not test-bound (LP-03).
- **Settled and durable:** debit/cost post once; invariants survive tick.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **LP-02 [Medium]** variable_rate_apply rejects lime while recommendations emit per-zone lime — see findings-and-fixes.md.
- **LP-03 [Medium]** Caller-authored target/buffer pH and rates are not bound to a completed soil test — see findings-and-fixes.md.
- **LP-04 [Low]** applyVariableRateToField has no live public caller — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — LP-02, LP-03, LP-04 remain open in current source. Current relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
