# Gate 10 — Repeatable and economical (guardian dogs)

A second working-dog season reaches terminal state without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` builds `TOOL_BY_NAME` with a duplicate-name throw; `providerVisibleTools` hides placeholders, so a second season cannot add dog tools. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#nonPlaceholderTools` |
| Registration/availability predicate | `assertLivestock` and `assertPredationState` validate dog head, species and guardian links each state check; `assignGuardian` caps at four protected herds per dog slot. | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, `#assertPredationState`; `src/farmbench/engine/predation.ts#MAX_GUARDIAN_HERDS` |
| Handler | `buyLivestock` recomputes dog head from persisted herds; `findTool` resolves one canonical name index. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/tools/registry.ts#findTool` |
| Engine mutation | `guardianWalkReduction`, `assignedGuardianReduction` and `predationRisk` are pure functions of persisted state and clock, so replay reproduces deterrence and risk. | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`; `src/farmbench/engine/predation.ts#assignedGuardianReduction`, `#predationRisk` |
| Scheduler/Night caller | `createLivestockSystem`, `createLaborSystem` and `advancePhase` run in fixed order with no reset branch in the audited chain. | `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/labor-system.ts#createLaborSystem`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | A replacement dog gets a new `HerdState.id`; old walks and assignments stay on the old id, and `MAX_PREDATION_EVENTS` bounds history growth. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS` |
| Observation/alert | Observation is recomputed from state each read; no hidden per-season efficacy accumulator gates the agent. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#buildObservationTail` |
| Recovery action | Once-per-phase walk/claim guards and `OWNER_RECOVERY_DAYS` prevent repeated free recovery in a new season. | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/wellbeing-system.ts#OWNER_RECOVERY_DAYS` |
| Buyer/disposal gate | Dog-sale attempts remain `INVALID_SALE` in every season; no product mint accumulates across replay. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` |
| Ledger/NAV settlement | `scoreFarmRun`, `computeNav` and `assertNavBreakdownReconciles` produce terminal state; technical support cost is reported separately from economic viability in the README. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#assertNavBreakdownReconciles` |

Verdict: Partially functional — harness/crash guards and refusal paths are source-verified, but the missing yard repair (GD-01), frozen yard-water flag (GD-02), absent dog fire/spill mutation (GD-03) and absent dog-bite liability (GD-04) keep full economic repeatability unverified.
Evidence class: source-verified
