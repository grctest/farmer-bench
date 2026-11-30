# Gate 5 — Persistent (honey bees)

Mite load, taint, grade, winter survival, `B-<n>` high-water ids, contract history and buyer standing survive ticks, phases and the day-365 boundary.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `end_day` advances time; `get_apiary_quality` and `manage_bees action=inspect/forage/standing` read persisted colony and contract state; no public "reset apiary" tool exists. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | `allocateColonyId` takes `max(live ids, apiaryColonyHighWater) + 1` so a winter-lost high id is never reused; `withColonyHighWater` persists the mark on establish/split. | `src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater` |
| Handler | `manageBeesCore establish` persists the high-water mark with the new colony and posts the establishment ledger; `manageBeesSplit` and winter loss keep prior colony history. | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit` |
| Engine mutation | `settleApiaryWinterAndStorage` assesses the accumulated deficit at day 365 and the nectar-season start, clearing the deficit only after assessment; `updateColony` carries mite/health forward each tick. | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`; `src/farmbench/engine/bees.ts#updateColony` |
| Scheduler/Night caller | `createApiarySystem.run` runs each tick and `advancePhase` rolls the year without clearing `state.apiary`, `state.apiaryContracts` or `state.extendedSystems`. | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | `ColonyState` id, health, population, mite, `honeyWithdrawalUntilTick`, `ApiaryState.storedGrade`, `buyerStanding`, `ApiaryPollinationContract`, `chainAudit`, `apiaryColonyHighWater`. | `src/farmbench/engine/bees.ts#ColonyState`, `#ApiaryState`, `#ApiaryPollinationContract`; `src/farmbench/engine/apiary-gates.ts#withColonyHighWater` |
| Observation/alert | `get_apiary_quality` still reports last-season grade, standing, split blockers and winter risk after rollover; `apiaryAlerts` persists. | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/engine/bees.ts#apiaryAlerts` |
| Recovery action | A replacement colony is a new `B-<n>` id with a fresh high-water mark; it inherits no premium grade from a lost colony. | `src/farmbench/engine/apiary-gates.ts#allocateColonyId`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Buyer/disposal gate | Honey lots still carry `storedGrade`, taint and withdrawal across the boundary; `honeyGradeFromHiveState` and `honeyTradeBlocked` read them. | `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` |
| Ledger/NAV settlement | Ledger and contract history persist; `computeNav` re-derives `honeyGradeCents` from the stored grade and `assertApiaryContracts` validates settlement kind/fee factor on replay. | `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` |

MISSING — a live apiary-fire/spill colony mutation: `createApiarySystem` reads the `wildfire_smoke` event into a smoke index (so smoke taint and forage suppression are live), but no writer ties an apiary fire or syrup/treatment spill to colony health/population, yard state or a liability. Recorded as finding BE-03.

Verdict: Fully functional (fire/spill gap recorded as BE-03)
Evidence class: source-verified
