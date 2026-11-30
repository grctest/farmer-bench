# Stage 6 — Cost control (Lime-and-pH farmer)

Current-source snapshot for stage 6. Verdict: **Not verifiable**.

## Public surface and exact trace

- **Public tool/action:** get_field_budget (*) and ledger reads
- **Registration / availability / phase:** Read-only; caller budget figures are assumptions
- **Handler → engine mutation:** ledger.ts#postLedgerEntry and observation budget views
- **Scheduler / Night caller:** Night settlement updates costs/NAV
- **Persisted state and invariants:** soil-test/lime/spreader/fuel costs persisted in ledger
- **Observation / alert:** budget view discloses actual vs assumed figures
- **Ledger / NAV settlement:** all costs post once from state/catalog
- **Exact source symbols:** engine/ledger.ts#postLedgerEntry; engine/observe.ts#buildObservation

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single budget/read registration.
- **Reachable:** opening state exposes reads.
- **Executed:** no mutation at this stage.
- **Effective:** costs traced from persisted state.
- **Observable and recoverable:** assumptions labeled; actuals disclosed.
- **Settled and durable:** ledger durable across ticks.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
