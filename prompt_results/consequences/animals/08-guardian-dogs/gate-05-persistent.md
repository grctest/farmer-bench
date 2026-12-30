# Gate 5 — Persistent

**Verdict: Met (with caveats)** (source-verified; no runtime probe).

The working-dog state is persisted on `HerdState` and the shared ledger; the year rollover is a pure clock transition (`advancePhase`) with no livestock reset writer. Freshness is computed from absolute day ordinals (`yearIndex*365 + day`), so a stale walk or water stamp never heals across a year boundary. Caveats: dead dog ids are not pruned from `guardianHerdIds` (M4) and fire/spill does not persist yard damage (M7).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | All dog/walk/assign/predation/dispose actions from gates 1-2; plus `get_observation`, `get_herd_status`, `manage_predation action=risk`. |
| Registration / availability predicate | As gate 1; no rollover-specific gate. |
| Handler | `buyLivestock`, `performSpeciesChore`, `assignGuardian`, `advancePredationNight`, `advanceHerdForTick`, `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`, `chooseDisposalMethod`. |
| Engine mutation | Immutable `FarmState` copies; the state object is serialised (`persisted-json.ts`, snapshot stores) and rehydrated without recomputing persisted values. |
| Scheduler / Night caller | `runNightDomainPasses` runs each night including the day-365 -> day-1 rollover night; `clock.ts#advancePhase` increments `yearIndex` and resets `day` to 1. |
| Persisted state | `head`, `valueCents`, `healthPct`, `conditionScore`, `feedReserveKg`, `waterReserveL`, `yardSiting`, `workingAnimal`, `care` (feed/water/vet/bedding stamps + `recentTasks`), `speciesDetail`, `predation` (`events`, `controls`, `guardianHerdIds`, `disposalMethod`, `beddingConditionPct`, `pestCount`, `guardianWalkYearIndex/Day`), `movements`, `incident`, `state.ledger`, `state.notices`. |
| Observation / alert | Every read derives from persisted state (`careStatus`, `predationRiskView`, `speciesChoreAlerts`, `predationAlerts`, `herdWelfare`, `livestockNavValueCents`). |
| Recovery action | Same as gates 1-3. |
| Buyer / disposal gate | Same as gates 1-2 (`WORKING_ANIMAL_NOT_SALEABLE` is species-derived and has no reset). |
| Ledger / NAV settlement | `state.ledger` persists; NAV recomputed from persisted head/health/condition; no cache keyed on year. |
| Exact source symbol | `clock.ts#advancePhase`, `species-husbandry.ts#guardianWalkReduction` (absolute ordinal), `predation.ts#predationRisk` (absolute ordinal + `state.clock`), `livestock-tick.ts#advanceHerdForTick` (walk-stamp clear on head 0), `state/invariants-livestock.ts#assertPredationState` (walk-stamp-on-empty invariant). |
| Evidence class | source-verified |

## Year-boundary assertions (source-derived)

1. **No reset writer.** A grep over the livestock domain (`livestock*.ts`, `species-husbandry.ts`, `predation.ts`) finds no `yearIndex === 1` or `day === 1` clearing of dog state. The only year-boundary event is `advancePhase` (`clock.ts`).
2. **Walk freshness crosses years correctly.** `guardianWalkReduction` compares `clock.yearIndex*365+clock.day` to `guardianWalkYearIndex*365+guardianWalkDay`; a day-360 walk is 5 days old on day 1 of the next year, not 0.
3. **Water freshness crosses years correctly.** The water care stamp uses the same absolute ordinal (`care.lastWaterCheckYearIndex/Day`) and a 2-day window.
4. **Health, care and predation history survive.** `healthPct`, `care.recentTasks[]`, `predation.events[]`, bedding/pest counters and `movements[]` are plain persisted fields; none is rewritten at rollover.
5. **Mortality debt survives.** The death movement ordinal and `care.recentTasks` dispose ordinals are absolute (`yearIndex*365+day`), so the paired-disposal clock and `deadStockDisposalGate` keep counting across the boundary.
6. **Replacement is not free protection.** A restock joins the existing dog herd (`existingIndex >= 0` path); `buy_livestock` does not write a walk stamp, and the prior stamp was cleared when `head` reached 0 (`withoutGuardianWalkStamp` in both the predation kill and daily mortality paths). The assignment link persists only as an inert reference (deterrence remains 0 until a fresh walk).
7. **No phantom product.** `guardian_dog` has `products: []`; the inventory path never contains a dog lot, so no lot can reappear at rollover.
8. **Caveat — unpruned assignment.** A dead dog's id remains in `guardianHerdIds`; `assignedGuardianReduction` returns 0 contribution but the link is still in persisted state (M4). A later `buy_livestock` on the same id plus a fresh walk would reactivate it as the same herd row.
9. **Caveat — yard damage.** Persisted `yardSiting` is unaffected by fire/spill, so a burned/unsecured yard can still report secured after an incident (M7).
