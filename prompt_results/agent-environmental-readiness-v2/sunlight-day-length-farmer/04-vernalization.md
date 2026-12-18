# Stage 4 - Vernalization

Whether winter/requirement crops accumulate chilling days and hold stem
extension until the requirement is met. **Source-verified**; no runtime probe was
run.

## What works

- One constant authority: `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`
  is 600 (~201) and `WINTER_WHEAT_CHILLING_HOURS` in `agronomy.ts` is derived
  from it (~278-279). The previous L1 duplicate-constant finding is resolved.
- The stand persists `vernalizationHours` (initialized by
  `createCropStand`, ~472-474), and the agronomy Night credits
  `nightChillHoursForSoilTemp` only for vernalizing stands
  (`agronomy.ts`, ~2003-2010; band and warm-night share in
  `src/farmbench/engine/chill-photoperiod.ts`, ~8-22). The zoned path credits the
  same rate (`crop-zones.ts`, ~793-799/856-868).
- Cumulative chill is irreversible and is the authority once present;
  `chillingHoursSincePlanting` is only the fallback for stands without the
  persisted counter (`agronomy.ts`, ~1199-1212).
- `#stageForStandGdd` holds `flowering`/`grain_fill`/`mature` at `vegetative`
  until `vernalizationSatisfied` (~650-675), and `effectiveGddForDay` scales
  thermal time by `vernalizationProgress` (~1063-1076, 1147-1184). Stem
  extension is therefore genuinely delayed, and whole-field harvest requires
  `stage === 'mature'` (`src/farmbench/tools/registry-work-order-harvest.ts`,
  ~285).
- Field status publishes progress, satisfaction, shortfall and a diagnosis
  (`observability.ts`, ~1036-1074), and the observation publishes a
  vernalization fraction (`observe-views.ts`, ~3356-3359).

## Gaps for an agent

- **The requirement cannot be paid off inside the scored year for the only
  light-sensitive crop.** Winter wheat's planting window is Aug 25-Oct 5 and
  its harvest window is July 5-20 of the following year
  (`winter_wheat.json`, ~11-58); `lat.md/crops.md#Crop development` records that
  in-year maturity on seed 1 remains unreachable and
  `tests/unit/engine/enh-weather-calibration.test.ts` (~631-664) pins it with and
  without light. The 600 h requirement itself is satisfiable in winter; the
  problem is the calendar horizon, not the chill total (Critical, C1).
- **The gate is double-applied.** Vernalization both holds the stage
  (`stageForStandGdd`) and continuously multiplies daily GDD by the progress
  fraction (`effectiveGddForDay`), so fall growth is near zero until 600 h are
  banked. The maturity sweep shows winter wheat taking ~90 days to reach 15% of
  target (`tests/unit/engine/phenology-maturity-sweep.test.ts`, golden curve
  ~210). Whether vernalization should scale all development or only the
  reproductive transition is a calibration decision, not documented as such.
- **The readout is crop-agnostic.** `vernalizationReadout` applies the
  winter-wheat requirement to any stand (`observe-views.ts`, ~743-759), and the
  observation publishes `vernalizationFraction` for corn/soybean too
  (`observe-views.ts`, ~3356-3359) (Medium, M2).
- The 600 h requirement is a provisional engine literal with no register entry
  (Low, L4).

## Verdict

**Mechanically functional** (persisted chill gates stage and GDD), but
commercially inert in the 365-day horizon for the only crop that uses it.
