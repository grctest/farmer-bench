# Stage 7 — Profit (Intercrop-grazing farmer)

Current-source snapshot for stage 7. Verdict: **Not verifiable**.

## Public surface and exact trace

- **Public tool/action:** Ledger/finance reads and computeNav reconciliation
- **Registration / availability / phase:** Read-only
- **Handler → engine mutation:** ledger.ts#postLedgerEntry and scoring.ts#computeNav
- **Scheduler / Night caller:** Night settlement updates cash/NAV
- **Persisted state and invariants:** state.invariants.ts#assertStateInvariants
- **Observation / alert:** observations expose cash/NAV but no persona margin
- **Ledger / NAV settlement:** companion/grazing/termination effects post once when reachable
- **Exact source symbols:** engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav; engine/state/invariants.ts#assertStateInvariants

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** read tools single-registered.
- **Reachable:** opening state exposes reads.
- **Executed:** no mutation at this stage.
- **Effective:** costs/yield traced but not measured.
- **Observable and recoverable:** readouts disclose cash/NAV.
- **Settled and durable:** durable across phase/year (committed-artifact).
- **Repeatable and economical:** no fixed-seed persona run; economic viability not verifiable.

## Findings touching this stage

- **C-60-1 [Critical]** direct companion termination is unreachable behind a work-order prerequisite — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — C-60-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
