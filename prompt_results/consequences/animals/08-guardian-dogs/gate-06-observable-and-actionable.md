# Gate 6 — Observable and actionable

Status tools and alerts disclose cause, severity, affected ids, deadlines, and enabling recovery before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_herd_status`, `get_species_status`, `get_owner_status`, observation tail | `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Registration/availability predicate | Read-only observation tools available in all phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Alerts carry `enablingTool` and due-day hints for walks, yard, and assignment | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Engine mutation | Walk/health/siting inputs to the reduction are the same values the readout explains | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` |
| Scheduler/Night caller | Night predation state feeds the same risk view the agent reads | `src/farmbench/engine/predation.ts#predationRiskView` |
| Persisted state | Ledger-derived care ages, neglect flag, and welfare band published per herd | `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare` |
| Observation/alert | `speciesChoreAlerts`, `predationAlerts`, `careStatus`, `herdWelfare`, owner band/slip/injury rates | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Every alert names its paid fix (`perform_species_chore`, `manage_predation action=assign_guardian`, yard chores) | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Buyer/disposal gate | Refusal codes name the enabling tool instead of hiding the block | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | `get_nav_breakdown` grounds cash/liability consequences before settlement | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |

Verdict: Pass
Evidence class: source-verified
