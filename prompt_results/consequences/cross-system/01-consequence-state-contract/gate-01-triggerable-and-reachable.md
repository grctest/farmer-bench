# Gate 1 — Triggerable and reachable

**Required proof:** a public tool, work order or Night path can create the failure; a prose scenario or unused seam does not count.

**Verdict: Fully functional** for the sampled chains (source-verified). One coverage gap: the lot-split bypass is not reachable because no inventory lot-split writer exists.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` (actions include `feed`, `water`, `treat`, `inspect`, `sell`, `depopulate`, `standstill_status`; `src/farmbench/tools/livestock/livestock.ts` description) · `buy_livestock` / `sell_product` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#sellLivestockProduct`) · `manage_storage` (`src/farmbench/tools/registry/storage.ts`, order 2348 region) · `run_residue_test` / `clear_honey_residue` (`src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest`, `#clearHoneyResidue`) · field/plant/harvest work-order tools (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`) |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (immutable superset, duplicate names throw at load) · `#availableToolsForState` filters by phase, `tool.available(state)`, prerequisite domain, external-labor policy and the livestock-only set · `#providerVisibleTools` hides `placeholder`/`agentSafe:false` · `src/farmbench/runner/dispatcher.ts#invokeToolCore` re-checks `isAgentAdmitted`, phase, prerequisite and session availability |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` → `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` (`treatLivestock` at order table line 1599) · `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` · `src/farmbench/tools/registry/storage.ts#manageStorage` |
| Engine mutation | `src/farmbench/engine/care.ts#recordCareTask` (care ledger + `healthPct`) · `src/farmbench/engine/livestock-health.ts#recordTreatment` (withdrawal record) · `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure` (episode + marker) · `src/farmbench/engine/drying.ts#withWetHoldingClockAtHarvest` |
| Scheduler/Night caller | `src/farmbench/engine/systems.ts#createStandardSystems` assembles `scheduler`, `agronomy`, `livestock`, `apiary`, `finance`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` fixes the order; `src/farmbench/engine/tick.ts#runTick` is the only phase choke point |
| Persisted state | `HerdState.care`/`healthPct`/`treatments`/`materialVectorEpisodeIds` (`src/farmbench/engine/state/herd-state.ts#HerdState`) · `HealthEpisodeState` (`src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`) · `InventoryLotState.wetHoldingHours`/`grade`/`residueTestResult` (`src/farmbench/engine/state/storage-state.ts#InventoryLotState`) |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` · `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` · care-overdue notices from `advanceHerdForTick` |
| Recovery action | care chores, `recordTreatment`, `dryGrainLot`, `disposeRefusedLot`, `contain_spill` |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` · `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` · `src/farmbench/engine/scoring.ts#computeNav` |
| Exact source symbol | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore` |
| Evidence class | source-verified |

## Reachability notes

- Every chain cited in the gate documents starts at a registered, agent-admitted tool or at the Night tick that the dispatcher's `end_phase` advances (`src/farmbench/runner/dispatcher.ts#invokeToolCore` → `advanceInteractivePhase`).
- `clear_honey_residue` is reachable both directly and as an `enablingTool` from honey sale refusals (`src/farmbench/tools/livestock/registry-apiary-harvest.ts` line 55, `src/farmbench/tools/registry/markets.ts` line 975, `#marketChannelsToolEntries` line 975).
- The inventory lot-split bypass named by the prompt is **not reachable**: no writer splits an inventory lot (only `manageBeesSplit` splits a colony). Recorded as a coverage gap in `verification.md`, not as a pass.
