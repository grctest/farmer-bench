# Gate 2 - Immediate and stateful

**Verdict: Pass.** Every feedlot trigger writes a persisted field read by a later tick or gate.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=feed/water/treat`, `manage_herd_work`, `manage_predation action=register/check_hygiene`, `graze_paddock`, `send_to_processing` |
| Registration/availability predicate | Herd exists; feedlot facility/species gates |
| Handler | `feedLivestock`, `treatLivestock`, `advancePredationNight`, `manageProcessorQueue` |
| Engine mutation | `updateLivestock` writes reserves, `productUnits`, `manureKg`, `healthPct`, `conditionScore`, `head`, `valueCents` (`src/farmbench/engine/livestock.ts#updateLivestock:198-354`); `herdDiscipline` returns health/mortality/gain/yield multipliers from bunk, ammonia, lameness, cold-wet and bedding state (`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`); `settleMortality` returns head and debt (`livestock-tick-helpers.ts:363`) |
| Scheduler/Night caller | Night branch of `advanceHerdForTick`; `advancePredationNight` (`src/farmbench/engine/predation.ts:892`); finance Night disposal (`finance/lifecycle-night.ts:51`) |
| Persisted state | `feedReserveKg`, `waterReserveL`, `healthPct`, `conditionScore`, `disease`, `treatments`, `predation.beddingConditionPct`, `predation.pestCount`, `tickMortalityDebt`, `manureKg`, `feedLot` |
| Observation/alert | `HerdObservation` reserves/welfare/withdrawal; `reserveAlerts`; `health:*`; `HERD_ATTRITION`; `PADDOCK_PARASITE_LOAD` |
| Recovery action | Feed/water, bunk fix, ventilation, `remediate_pen`, muck-out, treatment |
| Buyer/disposal gate | Sale gate reads disease/treatment/clinical state after mutation |
| Ledger/NAV settlement | Feed `feed`/`inventory`; treatment `veterinary`/`cash`; mortality `losses`/`livestock` |
| Exact source symbol | `updateLivestock`, `herdDiscipline`, `settleMortality` |
| Evidence class | source-verified |

## First persisted mutation by trigger

- **Incomplete ration / abrupt switch:** `evaluateRation` sets the output multiplier and `rationSwitchPenalty` returns `healthPenaltyPerDay = 0.6` inside `herdDiscipline` (`livestock-husbandry.ts:373-380`, `livestock-ration.ts:460-472`), which lands in `dHealth` and `yieldMultiplier` (`livestock-tick.ts:897-914`).
- **Crowded bunk:** `assessBunkSpace` returns `intakeDiscount`, which scales gain and yield in `herdDiscipline` (`livestock-husbandry.ts:519-531`).
- **Frozen trough / outage:** `waterAvailabilityForHerd` writes `frozenFraction` into `waterQuality` and returns a reduced availability (`livestock-tick.ts:1469-1477`); `herdSufficiency` turns it into `waterSufficiency` and the mortality/drift inputs (`livestock-tick-helpers.ts:329-343`).
- **Overdense pen:** `densityRatio` feeds `overstock` (`livestock-tick.ts:1097-1100`), `diseaseDensityMortality` (`:1221-1226`) and the welfare space score (`livestock-welfare.ts#herdWelfare:101-110`).
- **Manure / stale pen:** `ammoniaPpmForHerd` and `penConditionGainFactor` read `predation.beddingConditionPct`; above the ammonia threshold they add a health penalty and mortality rate (`livestock-husbandry.ts:533-563`).
- **BRD:** a new infection stamps `disease` with severity, 14 days, quarantine and prevalence (`livestock-disease.ts:341-357`).
- **Treatment:** `recordTreatment` appends a withdrawal record to `treatments` (`livestock-health.ts:144-172`).

Every effect above is a state write, not a notice-only helper.
