# Stage 4 — Drench decisions (Herd-work-day farmer)

Current-source snapshot for stage 4. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_herd_work action=drench (M/A/E) with sessionId, product/product_id, optional fecEpg/daysSinceFec
- **Registration / availability / phase:** Product/species gate; operator check; derived FEC fallback
- **Handler → engine mutation:** registry/herd-work.ts drench → engine/herd-work.ts#runDrenchDecision → livestock-husbandry.ts#drenchEfficacy → health.ts#recordTreatment
- **Scheduler / Night caller:** withdrawal consumed by Night sale-gate checks
- **Persisted state and invariants:** drenchResistance and treatment (fixed 56 ticks, HW-03) persisted
- **Observation / alert:** result exposes efficacy/resistance/withdrawal; alerts for due drench
- **Ledger / NAV settlement:** treatment cost and withdrawal block sales through shared gate
- **Exact source symbols:** engine/herd-work.ts#runDrenchDecision; engine/livestock-husbandry.ts#drenchEfficacy; engine/livestock-health.ts#recordTreatment

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single drench registration.
- **Reachable:** product in inventory and live session required.
- **Executed:** handler records treatment and compounds resistance.
- **Effective:** derived FEC/fabricated overrides disclosed; efficacy uses state rules.
- **Observable and recoverable:** resistance/withdrawal visible; enabling tools on rejection.
- **Settled and durable:** withdrawal ticks fixed by product-agnostic constant (HW-03).
- **Repeatable and economical:** repeat session fails safely; no season run.

## Findings touching this stage

- **HW-02 [Medium]** Operator qualification echoes caller skill only on rejection — see findings-and-fixes.md.
- **HW-03 [Low]** Drench withdrawal ticks are a hard-coded constant — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HW-02, HW-03 remain open in current source. Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
