# Stage 05 — Interaction with the enterprise

**Stage verdict: partially functional.** Dependent reads consume the persisted
`FieldState.amendments` records (never the caller's claim), and the effects
reach yield/quality through the tick for whole-field stands. For zoned stands
the uptake and water channels are skipped (H-1), so the enterprise effect is
incomplete on the default `realism_v1` config.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Effects read from persisted records, not caller claims | pass | source-verified | `amendmentUptakeFactor` / `amendmentWaterFactor` / `amendmentNitrogenCredit` iterating `field.amendments` (`soil-amendments.ts:479-522`) |
| N credit enters persisted soil nutrient pool | pass | source-verified | `agronomy.ts:1451-1461` → `applyNutrientFlux` |
| N credit reaches crop nutrient sufficiency and quality | pass | source-verified | `applyCropNutrientUptake` (`crop-nutrients.ts`) consumes soil N; `nutrientQuality` feeds `dailyQualityProduct` (`agronomy.ts:2048-2064`) |
| Whole-field quality gets uptake factor | pass | source-verified | `agronomy.ts:1879` |
| Whole-field water channel gets water factor | pass | source-verified | `agronomy.ts:2048` |
| Zoned quality gets either factor | **fail** | source-verified | `qualityForZone` (`agronomy.ts:2203-2355`) omits both (H-1) |
| Quality compounds into yield and harvest value | pass (whole-field) | source-verified | `dailyQualityProduct` → `cumulativeQuality`; `biologicalYield` (`yield.ts#biologicalYield`) / `crop-operations` harvest settlement |
| Herd state affected by compost | n/a | source-verified | compost acts on the field, not herd; no herd link |
| Second compost route (on-farm windrow) uses the same effect | partial / odd pricing | source-verified | `manure-storage.ts:979-1001` `applyFinishedCompost` → `applySoilAmendment` (charges retail price; L-3) |

## End-to-end trace

- **Public tools:** `apply_soil_amendment`, `get_amendment_status`, plus
  `get_field_status`/`get_observation` for the effect readouts.
- **Handler → engine mutation:** the amendment record is the only persisted
  input; all downstream reads recompute factors from `state.clock` and the
  record windows, so a replayed or partial caller claim cannot inject an effect.
- **Scheduler/Night caller:** `agronomy.ts#createAgronomySystem` runs per tick
  via `runTick` (`tick.ts:83`); there is no work-order or Night pass for the
  amendment. Harvest settlement reads the resulting `cumulativeQuality`.
- **Persisted state:** `FieldState.amendments`; soil nutrient pools; stand
  `cumulativeQuality` / `dailyQualityProduct`.
- **Ledger/NAV:** the application cost is expensed to `fertilizer`; the
  enterprise benefit appears in harvested lot value and NAV only after harvest.
- **Observation:** `amendmentProfile` and `get_amendment_status`; the field's
  quality-limited explain block (`observe-views.ts#harvestExplainView`) does not
  name the amendment channel explicitly (it is folded into physical quality).

## Notes

- `zoneSoils` are used by `qualityForZone` (`field.zoneSoils?.[zone.id] ??
  field.soil`); the amendment N flux is applied to `field.soil` in the
  whole-field pass, so on a field with separate `zoneSoils` the N reach to zone
  nutrient sufficiency is not established. This is part of H-1.
- `applyFinishedCompost` (`manure-storage.ts:979-1001`) also calls
  `applySoilAmendment` for `'compost'` and then applies the windrow's own
  nutrient load, so the same field can carry the compost profile plus the
  windrow nutrient application. Its setback/winter efficacy is not applied to
  the profile's 18 kg/ha credit (L-3).
- No dependent sale outlet reads an amendment; there is no compost sale path
  (`sell_product` routes non-livestock products away), so no sale gate applies.
- Runtime path not probed.

