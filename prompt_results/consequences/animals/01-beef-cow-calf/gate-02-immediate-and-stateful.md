# Gate 2 - Immediate and stateful

**Verdict: Pass.** Each trigger writes a persisted herd field on the tick that first applies it; no consequence lives only in a return value.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=feed/water`, `husbandry_task`, `graze_paddock`, `manage_livestock action=treat/breed/assist_birth/colostrum`, `report_disease` |
| Registration/availability predicate | Herd id must exist (`registry-livestock.ts:323` returns `UNKNOWN_ID`); action must be in the dispatch tables |
| Handler | `feedLivestock`, `waterLivestock`, `treatLivestock`, `breedLivestock`, `assistBirthLivestock`, `colostrumFollowup` |
| Engine mutation | `updateLivestock` writes `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `productUnits`, `manureKg`, `healthPct`, `conditionScore`, `head`, `valueCents` (`src/farmbench/engine/livestock.ts#updateLivestock:198-354`); `conditionDrift` returns the condition delta and health delta (`src/farmbench/engine/livestock-reserves.ts#conditionDrift`); `settleMortality` returns integer `mortalityHeadLost` and carried `mortalityDebt` (`src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`) |
| Scheduler/Night caller | Night-only branches: mortality, disease roll, dystocia roll, mastitis, bedding penalty, attrition notices (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick:729-1862`) |
| Persisted state | Reserve quantities, `healthPct`, `conditionScore`, `conditionScoreHistory`, `disease`, `breeding`, `colostrum`, `treatments`, `care`, `tickMortalityDebt`, `tickConditionOffset`, `realizedLossCents` |
| Observation/alert | `HerdObservation` exposes `feedReserveKg`, `waterReserveL`, `healthPct`, `frozenFraction`, `coverDaysRemaining`, `nutrition`, `welfare`, `withdrawal` (`src/farmbench/engine/observe.ts#HerdObservation:1254-1356`) |
| Recovery action | Feed/water care, treatment, colostrum, assisted birth |
| Buyer/disposal gate | `livestockSaleGate` reads `healthProgramme`, `treatments`, `disease` after the mutation |
| Ledger/NAV settlement | Feed consumption posts `feed`/`inventory` (`livestock-tick.ts:686-704`); mortality write-down posts `losses`/`livestock` (`livestock.ts:651-661`); treatment posts `veterinary`/`cash` |
| Exact source symbol | `updateLivestock`, `conditionDrift`, `settleMortality`, `advanceHerdForTick` |
| Evidence class | source-verified |

## First persisted mutation by trigger

- **Skipped feed/water:** reserve drawdown is the first mutation (`updateLivestock:280-281`); once the physical reserve is below the tick need, `starved` is true and `healthPct` loses 2.5 per tick (`livestock.ts:282-311`). `conditionDrift` simultaneously pushes `conditionScore` down from the shortfall (`livestock-reserves.ts:160-167`).
- **Overstocking:** `overstock` and `grazingPenalty` are computed from persisted head and acres (`livestock-tick.ts:1097-1100,1305-1324`) and fold into `healthPct` (`livestock-tick.ts:379-399`) and `extraMortalityRate` (`livestock-tick-helpers.ts:432-444`).
- **Dirty bedding:** `beddingStalenessPenaltyPerDay` returns 0.25 after seven days and is folded into care penalty (`src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay`, `livestock-tick.ts:569-583`).
- **Missed calving assistance:** `dystociaAtCalving` returns `calfLost` and `damHealthPenalty`, which persist on the herd (`livestock-tick.ts:976-1001`, `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`).
- **Missed colostrum:** `recordHerdBirth` banks a reserve and increments `newborns` (`src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`); `colostrumMortalityInputs` then feeds `neonatalMortality` into the mortality rate each Night (`livestock-tick.ts:1258-1272,1558`).
- **Disease:** a new infection stamps `disease` with severity, days remaining, quarantine and prevalence (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease:341-357`).

No notice or helper alone is credited as a consequence: every row above writes a field that a later tick or the sale gate reads.
