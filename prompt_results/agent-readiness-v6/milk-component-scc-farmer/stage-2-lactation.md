# Stage 2 - Lactation

Are daily milk, milking frequency, the 305-day lactation, dry-off economics/timing, automatic dry cows, and the parlor/robotic prerequisite live?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Ledger/NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Daily milk | `manage_livestock` (milking) / tick | `dailyMilkKg(cow, milkingsPerDay)` = curve fraction x peak, x missed-milking factor | `lactationDay`, `milking*` fields | herd detail | product units -> inventory value | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#lactationCurveFraction`, `#missedMilkingFactor` | source-verified |
| Yield calibration | - | `woodLactationYieldLbPerDay` inside `dailyMilkKg`; `calibratedPeakYieldKg` from genetics | - | - | - | `src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay`, `#CALIBRATED_DAIRY` | source-verified |
| 305-day / dry period | automatic at Night | `dairyDryOffDue(dayInMilk)` = day >= 305-60 = 245; `DRY_OFF` notice on the transition | `lactationDay` resets on calving | notice `DRY_OFF` | milk stops (tick helper returns 0) | `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue`, `#DAIRY_DRY_OFF_LACTATION_DAY`, `src/farmbench/engine/livestock-tick.ts` lines 1078-1094 | source-verified |
| Manual dry-off | `manage_livestock action=dry_off` | `dryOffLivestock` + `dryOffEconomics({daysInMilk,...})`: eligible at day 200, reports milk forgone and feed saved | breeding/lactation fields | result economics | - | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#dryOffLivestock`, `src/farmbench/engine/dairy-operations.ts#dryOffEconomics` | source-verified |
| Rebreeding | - | `rebreedingStatus`, voluntary wait in `dairy-operations.ts` | `breeding` | herd detail | - | `src/farmbench/engine/dairy-operations.ts#rebreedingStatus` | source-verified |
| Parlor / robotic prerequisite | milking action | requires a bound parlor/milker; `parlorQualified` in status | `milkingParlorMachineId`, `tankMachineId` | `get_dairy_status` reports qualification | - | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/engine/livestock-tick.ts` | source-verified |

## Assessment

Lactation is one calibrated curve authority with automatic dry-off at day 245 and a manual dry-off with published economics; the parlor qualification is visible. `shouldDryOff(daysInMilk, dryPeriodDays)` and `dairyDryOffDue(dayInMilk)` agree at the 60-day dry period (both day 245), so there is no split-brain dry rule. No finding at this stage.
