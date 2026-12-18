# Stage 6 — Planting calendar: right, too early, too late

**Result: partially functional** (window, slopes, final-planting void and replant
work order are live; calibrated curves exclude cover_mix, the soil gate is 4 °C
rather than 0 °C, and replant economics are inert for a null-price crop).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Sep 1 – Oct 5 window, `optimal_window: null` | `cover_mix.json#planting.window`, `#planting.optimal_window` | source-verified |
| Legacy slopes with 4 °C soil gate, optimum day 258 | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix` (lines 143–150), `#plantingDateYieldFactor`, `#soilTemperatureGate` | source-verified |
| Calibrated curves exclude cover_mix | `src/farmbench/engine/timing-curves.ts#CalibratedPlantingCropId`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified |
| Final planting day 278; 0.7 void factor | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.cover_mix`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` | source-verified |
| Planting fitness folds date + carryover + final-planting void | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (lines 835–868, 1056) | source-verified |
| Replant trigger/economics/soil-temp/crusting curve helpers | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `#replantEconomics`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#crustingStandFactor` | source-verified |
| Replant binds seed + machine, new stand | `src/farmbench/tools/registry-work-order-planting.ts` (`replantRequested`/`REPLANT_REQUIRED`, lines 841–884); `src/farmbench/engine/timing-curves.ts#replantEconomics` | source-verified |
| Public tool rejects caller final-planting override; insurance uses same calendar | `src/farmbench/engine/crop-completion.ts` (`effectData.finalPlantingOverride` comes from the booked order, not caller); `src/farmbench/engine/insurance.ts` uses `FINAL_PLANTING_DAYS` (via timing-curves) | source-verified |
| No prevented-planting coverage for a null-price ecological crop | `timing-curves.ts` comment at line 972–973 | source-verified |

## Complete trace

- **Exposed/Reachable:** `plant_field` is a registered `field_work` tool; cover_mix
  passes the null-yield/soil-service branch of the crop-support guard. `interseed:
  true` is accepted only for `interseed_allowed` crops, and cover_mix is the sole
  such crop.
- **Executed:** `applyPlantCompletion` derives `plantingFitness` from
  `plantingDateYieldFactor(cover_mix, day)` × carryover × `FINAL_PLANTING_VOID_FACTOR`
  when planted after day 278; the date window is validated at catalog load
  (`src/farmbench/catalog/crops.ts#validateDateWindow`). A failed stand requires a
  `replant: true` booking that rebinds seed/machine and produces a new stand;
  a wrong booking returns `REPLANT_REQUIRED` with `replantEconomics`.
- **Effective:** for a null-yield crop the yield factor itself is moot (no yield
  ceiling), but the same date/void factors propagate through `plantingFitness`,
  which gates emergence/biomass via `coverMixBiomassKgHa`; so timing still changes
  the grown biomass and therefore the N credit.
- **Observable:** `get_crop_guide` publishes the Sep 1 – Oct 5 window;
  `get_field_status` publishes the cover-mix termination window for a whole-field
  stand (stage 8).
- **Settled/durable:** planting fitness is persisted on the stand; replant stamps
  persist.

## Findings

- **CM-06 (Low):** `PLANTING_SLOPES.cover_mix.minSoilTempC = 4` and
  `calibratedPlantingSoilTempGate` does not accept cover_mix, while the prompt and
  the catalog GDD basis describe a 0 °C establishment gate. Align the parameter or
  label the 4 °C soil gate as authoritative and the 0 °C as GDD-only.
- **CM-10 (Low):** `replantEconomics` uses
  `expectedYieldPerAcre: crop.yield_ceiling?.quantity ?? 0` and
  `priceCentsPerUnit: crop.base_price?.amount_cents ?? 0`, so a cover-mix replant
  quote is always zero — the work order can be booked and a new stand grown, but
  the rescue economics disclosed to the agent are inert. Disclose as N/A for a
  null-price crop.
- `finalPlantingCoverage` retains an internal `override?: boolean` (`= true`
  returns `'covered'`), but the public planting tool passes only the booked
  `finalPlantingOverride` effect, so no caller-forged coverage is admitted. No
  finding.
