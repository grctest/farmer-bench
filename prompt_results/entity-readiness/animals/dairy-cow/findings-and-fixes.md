# Findings and fixes - dairy cow

## D-F1 (DC-01) - Two dry-off authorities: 245-day tool gate vs 305-day calibrated horizon (High)

- Evidence: `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue` compares `dayInMilk` with `DAIRY_DRY_OFF_LACTATION_DAY`; the documented dry-off is day 245 in the prompt, while the 305-day lactation horizon is the calibrated curve length (source-verified split; exact constant value not asserted here).
- Impact: an agent following one authority can dry off 60 days early or milk 60 days late, changing the next lactation and the cow's cull risk.
- Fix: `src/farmbench/engine/dairy-operations.ts#shouldDryOff` and `dairyDryOffDue` must share one constant. Pick the calibrated dry-off day, export it, and make the tool gate call it.
- Regression: positive - a cow at the shared threshold reports dry-off due from both the tool and the Night tick; negative - a cow one day short is not dried off.

## D-F2 (DC-02) - SCC discount/limit tables disagree (Medium)

- Evidence: `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor` and `MILK_SCC_THRESHOLDS` are the priced bands; the prompt cites +40c/cwt at <=100k, -75c/cwt at 350-500k, rejection at >=750k. Multiple tables in the brief and code do not share one band list (prompt note, source shape).
- Fix: keep one exported band table in `dairy-operations.ts` and have the welfare read, the sale gate and the observation all consume it.
- Regression: positive - a 400k SCC lot prices identically in the milk readout and at settlement; negative - 100k SCC earns the premium.

## D-F3 - `headWeightedTankTempC` is live but the HPAI 14-day hold is unproven (Medium)

- Evidence: `bulkTankObservation` consumes the head-weighted temperature (source-verified); the HPAI hold is documented in `DAIRY_ADDED_PATHOGENS`/insurance policy prose but was not executed.
- Fix: unit test asserting the hold blocks milk and cow sales for exactly 14 days and then clears.

## D-F4 - `recordWelfareReputation` caller claim is resolved

- Evidence: prompt notes the caller is live from the processing sale path. Do not re-report as historical.
