# Stage 2 - Cut timing

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `harvest_field` (`src/farmbench/tools/registry/field-work.ts:645`) |
| Phase | `*` |
| Schema | hand-written: `headerId/header_id/header`, `mismatchOverride`, `frostOverride`, `forecastMinC`, combine settings `cylinderConcaveMm` 0-30, `fanRpm` 400-1500, `groundSpeedKph` 2-12, `rotorSpeedRpm`, `sieveOpeningMm`, zone scope, `trafficOverride` (`field-work.ts:653-688`) |
| Handler | `createHarvestWorkOrder` after a closed-window check (`field-work.ts:689-696`) |
| Engine mutation | completion path `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts`) and harvest helpers in `crop-completion-harvest.ts` |
| Night caller | agronomy tick advances stand GDD and quality (`agronomy.ts:1405`, `:1975-2010`) |
| Persisted state | harvested lot in inventory (`harvest.ts#harvestToInventory`), field history |
| Observation | harvest report on the lot (`moisturePct`, `harvestReport`, grade, value) |

## Moisture derivation (caller cannot set it)

`harvestMoisturePct = estimateHarvestMoisture(stand, handlingProfile,
completedClock, seed, drydownRateOverride, state.climate)`
(`crop-completion-harvest.ts:526-533`). The drydown override comes from the
field's persisted microclimate profile, not caller args
(`crop-completion-harvest.ts:511-524`). Humidity-aware estimation lives in
`src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct`
(`:136`), fed by `calibratedDrydownRatePctPerDay`
(`src/farmbench/engine/calibrated-weather.ts:513`) through
`harvest-moisture.ts:249`.

Caller combine settings change machine losses, not moisture: they are validated
to bounds in the schema and priced as rotor loss/cracked dockage in the harvest
report.

## Loss chain

- `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:373`) for wet/delayed
  grain (`crop-completion-harvest.ts:570-590`).
- Soybean shatter: `soybeanShatterBushelsPerAcre`
  (`calibrated-weather.ts:558`) floors the shatter factor at 0.5
  (`crop-completion-harvest.ts:592-607`).
- `harvestedYield` applies loss and shatter once
  (`crop-completion-harvest.ts:608-615`), then
  `settleCropNutrientsAtHarvest` (`:610-616`).
- Lot creation: `harvestToInventory` with grade (`harvestGrade`) and moisture
  discount (`moistureDiscountCents`) in `src/farmbench/engine/harvest.ts`.

## Consistency checks

- Quantity, moisture and value are computed from one harvested-yield result and
  one settlement (no second application of the same loss factor): the dry
  shatter factor is the single calibrated curve, and the generic wet/delay loss
  is disabled for produce (`crop-completion-harvest.ts:570-576`).
- Caller `forecastMinC` only feeds the frost gate; it cannot replace persisted
  weather in the moisture estimate (`field-work.ts:653-688`).

## Stage verdict

**Fully functional (source-verified).** Moisture and loss are state-derived,
caller settings are bounded and priced, and the lot is internally consistent.
