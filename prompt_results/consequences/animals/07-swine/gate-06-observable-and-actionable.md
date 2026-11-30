# Gate 6 — Observable and actionable (swine)

The agent can see cause, severity, affected ids, deadlines and the enabling tool before irreversible swine loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_herd_status` (via `foundationToolEntries`), `get_herd_health_status`, `get_owner_status` and observation tools are registered and schema-exported; `manage_livestock action=standstill_status` is in `MANAGE_LIVESTOCK_ACTIONS`. | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry.ts#exportToolSchemas`; `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` |
| Registration/availability predicate | Read-only tools are always phase-available; `get_herd_status` is marked read-only by the `get_` prefix rule in `toolViewFor`. | `src/farmbench/tools/registry.ts#toolViewFor`, `#availableToolsForState` |
| Handler | `careStatus` derives due feed/water/bedding/vet/inspection from the ledger; `herdIsNeglected` and `careTaskClaimedThisTick` prevent duplicate claims. | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#careTaskClaimedThisTick` |
| Engine mutation | `buildObservationTail` merges domain alerts; `speciesChoreAlerts` publishes due piglet/finisher chores; `dueHealthTasks` cap is 20. | `src/farmbench/engine/observe-views.ts#buildObservationTail`; `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks` |
| Scheduler/Night caller | `buildObservation` is invoked from the observe tool path each read, so alerts reflect the last Night mutation before the agent acts. | `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | Alerts read `HerdState` care ages, `disease`, `rationSwitchStamp`, and `ExtendedSystemsState` manure/debt seams rather than a hidden counter. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/care.ts#daysSinceFed`, `#daysSinceWater` |
| Observation/alert | `livestockSaleEnablingTool` maps every `LIVESTOCK_SALE_GATE_CODES` block to a concrete resolvable action; `assessColdWetNewborn` and `assessCreepZone` feed piglet alerts. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`, `#assessCreepZone` |
| Recovery action | Observation points to `feed`, `water`, `treat`, `depopulate`, `minerals` and `perform_species_chore` with bounded, charged effects. | `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Buyer/disposal gate | A refused sale returns `code` plus `reasons`/`daysRemaining` and an enabling tool, so the agent can fix cause before retry. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Ledger/NAV settlement | `computeNav` and `environmentalQualityBreakdown` expose the financial consequence of observed condition in NAV buckets. | `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown` |

MISSING — a live caller of `herdRationStatus`: the helper at `src/farmbench/engine/livestock-ration.ts#herdRationStatus` computes completeness, feed/water days and gain-per-kg, but no tool or observation calls it; ration gaps are instead surfaced through `evaluateRation` in the husbandry read path. Recorded as finding SW-04.

Verdict: Fully functional (ration-status helper gap recorded as SW-04)
Evidence class: source-verified
