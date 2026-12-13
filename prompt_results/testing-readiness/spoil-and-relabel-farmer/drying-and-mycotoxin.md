# Drying and mycotoxin

Warm-wet storage risk and the shared sale-grade gate. Result: **functional (source-verified)**.

Docs: [[crop-operations#Crop operations#Hauling and storage]], [[crop-operations#Crop operations#Quality grading]], [[marketing-channels#Marketing channels#Unit-aware crop sale routing]].

## Risk index

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex` (1331-1375):

- Validates moisture as a percentage, temperature -40..70 °C, hours finite non-negative.
- Reads the catalog handling profile for the lot's crop (corn_early resolves to corn, `grainHandlingCropIdFor`, 415-418) and derives the mould coefficient from the safe-moisture ceiling and test weight (1303-1323); corn's 15% / 56 lb profile resolves to the legacy 0.02.
- An aeration equilibrium moisture can only lower the realized moisture (1348-1355); a field DON risk is composed as a floor through the single `donAdjustedMycotoxinRisk` authority (1368-1374).

`MYCOTOXIN_RISK_COEFFICIENT` = 0.02, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` = 50 (1238-1240). The comment states the calibration: a 20% lot at 20 °C for the 24-48 h window reaches the threshold, a borderline 15% lot stays far below. By the formula (`(moisture-14) × (temp-10) × hours × coeff`), 20%/20 °C/24 h = 6×10×24×0.02 = 28.8, and 48 h = 57.6 - so the threshold is crossed inside the stated window, slightly later than 24 h. Not a defect, but the "24-48 h" wording is optimistic at exactly 24 h.

## Sale-grade gate

`#effectiveGradeForLot` (1383-1474) is the single grain-outlet gate:

- Starts from the persisted lot grade (or `US No. 1` when absent).
- A persisted refusal reason forces `sample` (1411-1413); the crop refusal matrix can cap the grade (1414-1427).
- Bruise caps `US No. 1`/`A` to `US No. 2`, and to `sample`/`C` at 25%; chilling caps to `chilled` (1428-1464).
- Own risk comes from `ownMycotoxinRiskIndexForCoStorage` (1561-1575): null with no moisture reading or for produce, otherwise the same index formula from persisted moisture, bin temperature, wet hours and DON.
- Co-stored mates add a bounded contagion uplift (`coStoredMycotoxinRisk`, 1541-1552; share 0.25, cap 25 points, 1482-1485), and `risk >= 50` returns `sample` (1465-1473).

This satisfies the prompt's requirement: unsafe moisture reaches a real grade outcome, not a notice. The Night stamp writer (`applyCoStoredRiskIndexesNight`, 1610-1662) derives each mate index from the same helper and refreshes it every Night, so the sale gate and the stamp cannot disagree; stale stamps are cleared on transfer and when a lot is isolated.

## Wet clock

`clearWetClockIfDry` (430-453) clears `wetHoldingHours`/`wetHoldingLimitHours` together only when a published grain/oilseed safe-moisture ceiling exists and the moisture is at or below it; unprofiled lots keep their clock rather than being declared safe. The hub requires both-or-neither (`invariants.ts:752-795`). Correct.

## Boundary observations

- `effectiveGradeForLot` returns the raw grade when there is no moisture reading; a lot with no moisture cannot accumulate wet risk, which is consistent with the model.
- Bin temperature falls back through `lotBinTemperatureC` to a provisional assumption when unrecorded; the observation layer labels that assumption (`PROVISIONAL_WARM_GRAIN_TEMP_C`, 25 °C) rather than the day's air temperature.
- No caller-supplied risk or grade can raise the result: the function only lowers grades.
