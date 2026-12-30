# 04 — Vernalization

## Scope

Do winter/requirement crops accumulate vernalization days and gate stem extension until satisfied?

## What works

- The chilling requirement is a single published constant: `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`. `agronomy.ts#WINTER_WHEAT_CHILLING_HOURS` re-exports it.
- Chilling accrues once per **Night** from the settled soil temperature: `nightChillHoursForSoilTemp(soilTempC)` gives 24 h when `soilTempC < CHILLING_SOIL_TEMP_C` (7 °C) and 15 % of that (`WARM_NIGHT_CHILL_SHARE = 0.15`, i.e. 3.6 h) on a warm night (`chill-photoperiod.ts`). The delta is applied only for `vernalizationIncluded === true` stands (`agronomy.ts` ~2035–2045; `crop-zones.ts#advanceZoneTick` supplies the same delta for zoned stands).
- The accumulation is **irreversible and persisted** on the stand (`stand.vernalizationHours`); re-reading it does not reset.
- Two gates are live:
  - **Numeric gate:** `effectiveGddForDay` multiplies the thermal GDD by `vernalizationProgress(hours, 600)`, so a cold-short autumn accrues thermal time at a fraction (not zero).
  - **Stage gate:** `stageForStandGdd` (called by `advanceCropStandTick`) holds the stand at `vegetative` when GDD would otherwise label it `flowering`, `grain_fill` or `mature` and `vernalizationSatisfied(hours, 600) === false`. `stageHoldForStand` publishes `{ reason: 'vernalization_chilling_short', wouldBeStage, requiredChillingHours, chillingHours }`.
- Observation surfaces: `get_field_status` publishes `vernalizationFraction` and a `vernalization` readout `{ hours, requiredHours, shortfallHours, basis, enablingTool: 'get_field_status' }` for winter wheat (`observe-views.ts#vernalizationReadout`), and `stageHold` when a stage is being held.
- The live probe confirmed chilling accrues (hours > 0) through the autumn nights and the stage remains `vegetative` (see [07-profit.md](07-profit.md)).

## What is broken or missing for an agent

1. **`vernalizationFraction` is reported for every crop, with winter-wheat semantics.** `observe-views.ts` (~5046) unconditionally writes `vernalizationFraction: vernalizationFraction(stand.vernalizationHours ?? 0, WINTER_WHEAT_CHILLING_HOURS)`. A corn or soybean stand has `vernalizationHours` undefined → the field status prints `vernalizationFraction: 0`, which reads as "0 % of a chill requirement met" for a crop that has no requirement. Only `vernalizationReadout` is correctly gated on `cropId === 'winter_wheat'`.
2. **The required chilling hours are not discoverable before planting.** `get_crop_guide` publishes `vernalizationIncluded: true` but not the 600-hour requirement or the 7 °C soil-temperature band; the agent can only learn the requirement after planting by reading `get_field_status.vernalization.requiredHours`.
3. **Only one crop can vernalize** (`winter_wheat`; `catalog/data/crops/*.json` `vernalization_included` is true only there). The zoned stand-craft also keys `vernalizationIncluded` on `input.cropId === 'winter_wheat'` rather than the catalog flag (`crop-zones.ts` ~570), unlike the whole-field path (`crop-completion.ts` reads `crop.gdd.vernalization_included`).
4. Because winter wheat cannot reach `mature` in-year anyway ([07-profit.md](07-profit.md)), the `stageHold` gate is practically unreachable: the stand's GDD never reaches the 825-GDD flowering threshold from a legal sowing date, so the gate "holding stem extension until chilled" never visibly fires.

## Evidence

- Source: `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#vernalizationProgress`, `#vernalizationSatisfied`, `#stageForStandGdd`, `#stageHoldForStand`, `#effectiveGddForDay`, `#advanceCropStandTick`; `src/farmbench/engine/chill-photoperiod.ts#nightChillHoursForSoilTemp`; `src/farmbench/engine/agronomy.ts` (vernalization delta + `quarterlyCropGdd`); `src/farmbench/engine/crop-zones.ts#advanceZoneTick`; `src/farmbench/engine/observe-views.ts#vernalizationReadout`.
- Docs: `lat.md/crops.md` (Crop development — "GDD is gated by vernalization and photoperiod").
- Live probe: see the `vh` column of the day-by-day trace in `verification.md`.

## Fix

- Gate `vernalizationFraction` on `stand.vernalizationIncluded === true` (or emit it only with the `vernalization` readout).
- Publish the 600-hour requirement and the 7 °C soil band in `get_crop_guide` (e.g. a `vernalization: { requiredHours, soilTempC }` block beside `gdd`).
- Use the catalog flag in `crop-zones.ts` to match the whole-field path.
