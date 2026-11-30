# Stage 5 — Standstill and sale gates (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 5. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** manage_livestock sell, cull_livestock, process_livestock, send_to_processing, sell_product, auction, processor delivery
- **Registration / availability / phase:** One authoritative gate across all outlets; certificate prerequisites
- **Handler → engine mutation:** each outlet → engine/livestock-sale-gate.ts#livestockSaleGate before inventory/head/cash mutation
- **Scheduler / Night caller:** Gate runs synchronously in the invoking handler
- **Persisted state and invariants:** state unchanged on rejection; evasion fine once-only map persisted
- **Observation / alert:** gate code/reason/enablingTool and withdrawalTicksRemaining echoed by every outlet
- **Ledger / NAV settlement:** postEvasionFine posts bounded fine; receivables/cash post once after clear
- **Exact source symbols:** engine/livestock-sale-gate.ts#livestockSaleGate#postEvasionFine; tools/registry/markets.ts; tools/livestock/registry-livestock-sales.ts; tools/registry/animal-care.ts; tools/livestock/registry-livestock-depth.ts

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single gate authority called at every named outlet.
- **Reachable:** arrival/quarantine/withdrawal/certificate inputs state-derived.
- **Executed:** rejection returns before mutation; rollback preserved.
- **Effective:** every outlet enforces the same persisted truth (BF-01 resolved).
- **Observable and recoverable:** specific rejection codes and enabling tools returned.
- **Settled and durable:** fine/posting once-only; invariants survive tick.
- **Repeatable and economical:** guard paths fail safely; no dispatcher probe.

## Findings touching this stage

- **BF-02 [Medium]** Unreported HPAI evasion fine is deferred to a later sale — see findings-and-fixes.md.
- **BF-01 [RESOLVED]** sale-gate parity across every outlet — no longer reproduces.
- **BF-03 [RESOLVED]** certificate identity survives movement-cap eviction — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
