# Gate 3 — Progressive and bounded (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon. No runtime probe was authorized.

**Gate verdict: PASS with one valuation caveat (source-verified).** Degradation grows with
elapsed time or repeated exposure and every curve has an explicit clamp. There is no
instant reset in the physical chain; the caveat is that standing-crop NAV does not follow
the persisted shatter loss (finding F2).

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | Omission is the trigger: no `harvest_field`/`spray_field`/`irrigate_field`/`fertilise_field`/`manage_storage dry/aerate` call. Exposure tools: `plant_field`, `manage_storage`. |
| Registration and availability predicate | All phase-gated as in gate 1; Night degradation needs no agent call. |
| Handler | `createHarvestWorkOrder`, spray/fertilizer creators, storage actions. |
| Engine mutation | `advanceCropStandTick`; `grainNightShrinkLoss`; `advanceStoredCropQuality`; `advanceWetHoldingClocks`; `siloHeatingLossBu`; `continuousCornYieldFactor`. |
| Scheduler/Night caller | `createAgronomySystem` (daily stand advance, stored-quality Night at agronomy line 2196); `createMarketSystem` (Night shrink/heating/wet clocks); `createSchedulerSystem` (work-order dispatch). |
| Persisted state | `gddAccrued`, `cumulativeQuality`, `qualityHistory`, `shatterPct`, `floweringHotDays`, `infectionPressure`, lot `moisturePct`/`grade`/`storageLossPct`, `wetHoldingHours`, structure `pestPopulation`. |
| Observation/alert | Standing-shatter alert at ≥5%, infection alert at ≥0.5, silo-heating notice, wet-holding-limit notice, pest-contamination notice, storage risk readout. |
| Recovery action | Spray, irrigate, dry/aerate, bait, harvest, dispose. |
| Buyer/disposal gate | `effectiveGradeForLot` (sample at risk ≥50), severe-moisture gate, refused-lot disposal. |
| Ledger/NAV settlement | Night `storage`/`heating` losses post to ledger and reduce inventory; `crop_sales` at sale. |
| Exact source symbol | `src/farmbench/engine/phenology.ts#advanceCropStandTick`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss`; `src/farmbench/engine/market-system.ts`; `src/farmbench/engine/timing-curves.ts#standingShatterPct`, `#shatterLossFactor`; `src/farmbench/engine/yield.ts#continuousCornYieldFactor`. |
| Evidence class | source-verified. |

## Progression and clamps

| Process | Progression | Clamp / bound | Reset? |
|---|---|---|---|
| GDD and stress | daily thermal time × stage quality | GDD stage ladder; quality product is geometric (one bad channel drags the stand) | No; `cumulativeQuality` only falls |
| Standing shatter | `standingShatterPct(daysStanding)` each Night after maturity, `max` with prior | 0–100%; harvest factor floors at 0 | No |
| Harvest delay | `0.3` loss points per delayed day plus wet/dry terms | total loss 0–100 (`moistureCoupledHarvestLossPct`) | No |
| Wet holding | hours advance every phase window | 24 h per Night settlement; limit from catalog 24–48 h | Cleared only by drying/aeration to safe moisture |
| Bin spoilage | daily fraction × prep multiplier × mixing share | cumulative `storageLossPct` capped at 0.95 | Regrade in place; not reset |
| Mycotoxin | moisture × warm degrees × hours, catalog coefficient | risk ≥50 grades `sample`; aeration equilibrium can only lower it | No |
| Storage pests | population grows on warm/moist unbaited grain | `MAX_STORAGE_PEST_POPULATION`; spread threshold | Paid bait clears |
| Continuous corn | 2/3/4+ seasons | −5/−10/−15% | No; history is 4 seasons |
| Pest pressure | basis-point accrual with daily cap | `PEST_PRESSURE_CAP_BASIS_POINTS` | Seasonal decay only |

## Caveat

The persisted `shatterPct` is not read by `growingCropValueCents`
(`src/farmbench/engine/crop-valuation.ts`, lines 42–67), so the NAV of a deteriorating mature
stand is flat while its realizable harvest value falls to zero at 365 days delayed. That is
a valuation gap, not a physical reset; the physical loss is correctly progressive and
bounded. Reported as F2 in `findings-and-fixes.md`.
