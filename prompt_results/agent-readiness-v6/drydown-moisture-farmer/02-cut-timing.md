# Stage 2 — Cut timing

**Gate verdict: functional in source.** Harvest moisture is derived from the persisted stand and seeded weather history; the settlement path does not accept a caller moisture label.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Public tool/schema | `harvest_field` registered at `src/farmbench/tools/registry/field-work.ts:599`, invoking `createHarvestWorkOrder` (`registry-work-order-harvest.ts`) | source-verified |
| Registration/availability | `field_work` domain, phase `M/A/E`; closed harvest window refused with `WORK_WINDOW_CLOSED` (`field-work.ts:190`) from the cached work-window seam | source-verified |
| Handler | `createHarvestWorkOrder` builds the order; `maybeActivateCropWorkOrder` binds or proposes (`tools/registry-work-orders.ts`) | source-verified |
| Moisture input | `estimateHarvestMoisture` (`src/farmbench/engine/crop-completion.ts:577`, weather-day loop `:634-665`) reads the stand's maturity ordinal and generated weather history, routed through `estimateCalibratedHarvestMoisturePct` (`harvest-moisture.ts:270`) which uses humidity-aware drydown (`estimateFieldHarvestMoistureWithHumidityPct`, `harvest-moisture.ts:136`); called from harvest completion at `crop-completion-harvest.ts:521` | source-verified |
| Calibrated dry-down | `CALIBRATED_DRYDOWN` (`src/farmbench/engine/calibrated-weather.ts:487`) with `calibratedDrydownRatePctPerDay` (`:513`), `soybeanEmcMoisturePct` (`:540`) | source-verified |
| Moisture-coupled loss | `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:373`) called at `crop-completion-harvest.ts:573` | source-verified |
| Soybean shatter | `soybeanShatterBushelsPerAcre` (`calibrated-weather.ts:558`) called at `crop-completion-harvest.ts:591` | source-verified |
| Grade | `harvestGrade` (`src/farmbench/engine/harvest.ts:275`) and `moistureDiscountCents` (`harvest.ts:300`) | source-verified |
| Lot creation | `harvestToInventory` (`harvest.ts:811`) mints the harvested lot with product, integer quantity, moisture, grade and value | source-verified |
| Persisted state | Lot moisture/wet-holding clock stamped by `withWetHoldingClockAtHarvest` (`drying.ts:1301`) through the harvest completion | source-verified |
| Observation/alert | `get_field_status` predicted moisture; harvest window alerts through `assessWorkWindow`/`workWindowAlerts` (`lat.md/weather.md#Work windows`) | source-verified |
| Ledger/NAV | Harvest settlement posts the crop-work ledger entries in `applyCropWorkOrderCompletion`; growing crop value read by `computeNav` (`scoring.ts:782`) | source-verified |

## Notes

- `moistureCoupledHarvestLossPct` is called with `dryShatterMoisturePct: 0` and the dry-shatter penalty is priced by the calibrated shatter factor instead (`crop-completion-harvest.ts:566-596`), so dry shatter is not double-counted.
- A caller cannot set harvest moisture through `harvest_field`: `registry-work-order-harvest.ts` reads only header/combine settings, not moisture. Settlement's `drydownRateOverridePctPerDay` comes from persisted field state — `field.microclimate?.drydownRatePctPerDay` or the resolved field weather profile (`crop-completion-harvest.ts:509-520`) — not from the harvest tool arguments.
