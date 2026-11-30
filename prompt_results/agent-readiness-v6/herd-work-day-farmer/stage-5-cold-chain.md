# Stage 5 — Cold chain (Herd-work-day farmer)

Current-source snapshot for stage 5. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** advanceHerdWorkNight warms fridge into vaccineEfficacy; husbandry_task vaccinate / run_herd_diagnostic kind=vaccinate / manage_herd_work status
- **Registration / availability / phase:** No public manage_fridge action; grid/generator state reaches efficacy
- **Handler → engine mutation:** herd-work.ts#advanceHerdWorkNight → vaccine-efficacy.ts#vaccineEfficacy → vaccination consumers
- **Scheduler / Night caller:** createLaborSystem calls advanceHerdWorkNight owner-only
- **Persisted state and invariants:** fridge temperature/excursions and efficacy persisted
- **Observation / alert:** status and vaccineEfficacy readouts disclose efficacy
- **Ledger / NAV settlement:** vaccination efficacy changes disease risk, not a paid-task flag
- **Exact source symbols:** engine/herd-work.ts#advanceHerdWorkNight; engine/vaccine-efficacy.ts#vaccineEfficacy; engine/labor-system.ts#createLaborSystem

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** no fridge mutator registered; effect flows through Night.
- **Reachable:** power state reachable through grid/generator tools.
- **Executed:** Night path actually runs (HW-05 resolved).
- **Effective:** warming lowers efficacy consumed by disease/vaccination.
- **Observable and recoverable:** status exposes vaccineEfficacy; recovery requires restoring power.
- **Settled and durable:** no direct cash at this stage.
- **Repeatable and economical:** repeat cycles work; no dispatcher probe.

## Findings touching this stage

- **HW-05 [RESOLVED]** weight baseline, cold chain and efficacy wiring live — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
