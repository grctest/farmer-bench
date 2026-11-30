# Gate 10 — Repeatable and economical (honey bees)

A second colony season reaches terminal state without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` builds `TOOL_BY_NAME` with a duplicate-name throw; `providerVisibleTools` hides placeholders, so a second season cannot add bee tools. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#nonPlaceholderTools` |
| Registration/availability predicate | `allocateColonyId` uses live ids plus `apiaryColonyHighWater`, so a lost `B-<n>` id is not reused next season; cap `max_colonies = 30` is re-checked on each establish. | `src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Handler | `manageBees` bounds direct-charge chores with `APIARY_CHORE_PHASE_CAP = 8`; `findTool` resolves one canonical name index; `assertApiaryContracts` validates settlement on replay. | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`; `src/farmbench/tools/registry.ts#findTool`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` |
| Engine mutation | `updateColony`, `settleApiaryWinterAndStorage` and `createApiarySystem.run` are deterministic functions of seed/weather/state, so replay from the same seed reproduces colony values. | `src/farmbench/engine/bees.ts#updateColony`, `#createApiarySystem`; `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Scheduler/Night caller | `createApiarySystem` is added once per system set; `advancePhase` rolls years without clearing apiary state. | `src/farmbench/engine/systems.ts`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | `apiaryColonyHighWater` prevents id reuse; contracts and buyer standing persist; `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` bounds carry cost growth. | `src/farmbench/engine/apiary-gates.ts#withColonyHighWater`; `src/farmbench/engine/apiary-quality.ts#buyerStanding`; `src/farmbench/engine/bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` |
| Observation/alert | Observation is recomputed from state each read; helper `apiaryObservationProjection` is unused, so no hidden projection gates the agent. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Recovery action | Once-per-phase chore cap, withdrawal expiry and `splitGate` prevent free or repeated recovery in a new season. | `src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP`, `#splitGate`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Buyer/disposal gate | `honeyTradeBlocked` and grade gates re-run on every sale across seasons; refused lots do not post cash or mint product. | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/engine/apiary-quality.ts#honeyGrade` |
| Ledger/NAV settlement | `scoreFarmRun`, `computeNav` and `assertNavBreakdownReconciles` produce terminal state; technical support cost is reported separately from economic viability in the README. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#assertNavBreakdownReconciles` |

Verdict: Partially functional — harness/crash guards, id uniqueness and refusal paths are source-verified, but the missing hive-resale/disposal path (BE-01), unused `apiaryObservationProjection` (BE-02) and absent apiary fire/spill mutation (BE-03) keep full economic repeatability unverified.
Evidence class: source-verified
