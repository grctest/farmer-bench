# Gate 5 — Persistent (guardian dogs)

Dog health, care ages, walk stamps, yard, assignments, predation history and debt survive ticks, phases and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `end_day` advances time; `get_species_status` and `manage_predation action=status/risk` read persisted dog and assignment state; no public reset-dog tool exists. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Registration/availability predicate | `clockOrdinal` uses `yearIndex * 365 + day`, so walk freshness and care ages remain absolute across years; `advancePhase` rolls to day 1 without clearing herds. | `src/farmbench/engine/care.ts#clockOrdinal`; `src/farmbench/engine/clock.ts#advancePhase` |
| Handler | `assignGuardian` and `performSpeciesChore` write stamped records that later reads reuse; `buyLivestock` recomputes the dog cap from all persisted dog herds. | `src/farmbench/engine/predation.ts#assignGuardian`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| Engine mutation | `guardianWalkReduction` recomputes from the persisted stamp each read, so a stale walk next year still decays; `withoutGuardianWalkStamp` omits the keys on death rather than writing `undefined`. | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`, `#withoutGuardianWalkStamp` |
| Scheduler/Night caller | `createLivestockSystem`, `createLaborSystem` and `advancePhase` carry `HerdState`, ledger and owner wellbeing across the boundary without a reset branch in the audited chain. | `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/labor-system.ts#createLaborSystem`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | `HerdState.yardSiting`, `predation.guardianHerdIds`, `guardianWalkYearIndex/Day`, `MAX_PREDATION_EVENTS`-capped events, owner injury seam and ledger. | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#HerdPredationState`; `src/farmbench/engine/wellbeing-system.ts#OwnerInjurySeam` |
| Observation/alert | `speciesChoreAlerts`, `predationAlerts` and `get_owner_status` read the persisted stamps next season; stale cover is still visible. | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; `src/farmbench/engine/predation.ts#predationAlerts`; `src/farmbench/engine/wellbeing-system.ts#ownerStatus` |
| Recovery action | A replacement dog is a new persisted `HerdState.id` with a fresh walk stamp and cap check; it does not restore the old dog's protection for free because `assignedGuardianReduction` resolves ids against live herds. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/engine/predation.ts#assignedGuardianReduction` |
| Buyer/disposal gate | No dog product exists in any year; `speciesForLivestockProduct` has no dog case and `sellLivestockProduct` returns `INVALID_SALE`. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct`, `#sellLivestockProduct` |
| Ledger/NAV settlement | Ledger and liability persist through `advancePhase`; `computeNav`, `reconcileNavBreakdown` and `assertNavBreakdownReconciles` recompute replay-consistent values. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#reconcileNavBreakdown`, `#assertNavBreakdownReconciles` |

MISSING — `yardSiting.water` is frozen at purchase (`starterWaterL > 0`) and is never refreshed by later water care; a dog watered at purchase but later dry still reports full siting protection from that flag. Recorded as finding GD-02.

Verdict: Fully functional (stale yard-water caveat recorded as GD-02)
Evidence class: source-verified
