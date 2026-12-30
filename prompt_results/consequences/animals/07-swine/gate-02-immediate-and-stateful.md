# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).** Every triggerable swine omission mutates persisted `HerdState`
(health, condition, care ages, ration stamp, manure, disease, mortality debt, or liability) rather
than only returning a notice.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | `manage_livestock` (feed/water/microclimate/shelter/remove_manure/clean_incident/pen_cleaning), `husbandry_task`, `buy_livestock`, `quarantine_herd`, `apply_manure`, `cull_livestock`, `process_livestock`, `send_to_processing` |
| Handler | `feedLivestock`, `waterLivestock`, `microclimateLivestock`, `removeManureLivestock`, `cleanIncidentLivestock`, `husbandryTask`, `buyLivestock`, `quarantineHerd` |
| Engine mutation | `recordCareTask` writes `HerdState.care.{lastFed,lastWaterCheck,lastBedding}` + `recentTasks`; `feedLivestock` writes `feedLot.{components,bunkCmPerHead,lastRationChange*}`, `feedReserveKg`, `healthPct` (hazard), `feedQuality`; `waterLivestock` writes `waterReserveL`/`waterQuality`; `microclimateLivestock` writes `creepZoneWarmed`; `quarantineHerd` writes `quarantineUntilDay`; `apply_manure` debits `herd.manureKg` and records a violation |
| Scheduler / Night caller | `advanceHerdForTick` (health, condition, mortality, disease, gestation, manure); `advanceHerdIncidentsNight` |
| Persisted state | `HerdState.healthPct`, `conditionScore`, `tickMortalityDebt`, `tickConditionOffset`, `care.*`, `feedLot.*`, `manureKg`, `disease`, `quarantineUntilDay`, `treatments`, `breeding` |
| Observation / alert | `careStatus` reasons (`feed`, `water`, `bedding`, `pen_cleaning_due`, `vet`, `feed_reserve_empty`), `HERD_INFECTION`, `WATER_AVAILABILITY_LOW`, `FEED_HAZARD_LOT`, `HUSBANDRY_DISCIPLINE` notice |
| Recovery | `manage_livestock action:feed/water/treat`, `husbandry_task`, `microclimate` |
| Buyer / disposal | `livestockSaleGate` reads persisted `disease`/`quarantineUntilDay`/`treatments` immediately |
| Ledger / NAV | feed purchase debit, care chore hours (labour), mortality write-off via `settleMortality` → `livestockWriteOffEntries` |
| Source symbol & evidence | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `.../livestock-tick-helpers.ts#settleMortality`, `src/farmbench/engine/care.ts#recordCareTask`; **source-verified** |

## Required proof

- **First material effect is persisted:**
  - Not feeding on schedule → `lastFedDays > 1` → `careStatus.healthPenaltyPerDay` rises and
    `healthPct` drops in the Night tick; `feedReserveKg` drains to 0 → `feedSufficiency`/
    `waterSufficiency` 0 → `dailyMortality` rises.
  - Wrong/incomplete ration → `feedLot.components` persisted; `evaluateRation` returns
    `complete:false`; `herdDiscipline` multiplies `gainMultiplier` (0.45 missing, 0.7 substitute)
    and `yieldMultiplier` (0.6/0.85); abrupt switch stamps
    `feedLot.lastRationChange{YearIndex,Day}` for a 7-day `rationSwitchPenalty`.
  - Overcrowding (`head > 0.85 × 100`) → `overstock` in `adjustedHealthPct`, `diseaseDensityMortality`
    and `overstock` mortality term.
  - Overstock at buy → `HOUSING_CAP_EXCEEDED` before any state or ledger mutation.
  - Bad feed lot (mould/assay) → `assessFeedHazard` health penalty and `valueFactor` applied to
    `feedReserveValueCents`.
  - Farrowing creep not warmed → `assessCreepZone` → `headLost` (`ceil(piglets × 0.25)`) and +1
    health penalty persisted in the same tick.
  - Treatment → `treatments` record with `withdrawalTicks`; sale blocked immediately.
  - Fire/spill risk → `registerHerdIncident` persists `incident` and `advanceHerdIncidentsNight`
    applies health/condition/feed debits.
- **No phantom state:** helper-only `advanceReproduction` is not used as a mutation (advisory).
