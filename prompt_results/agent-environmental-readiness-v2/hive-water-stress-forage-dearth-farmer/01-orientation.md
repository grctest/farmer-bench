# Stage 1 - Orientation

Does the apiary readout expose colony water reserve, dearth floor and the next enabling
water action?

**Verdict: PARTIAL.** Water reserve, stress flag and the enabling tool are exposed. The
dearth floor is only partially exposed, and heat-driven demand is not modelled at all.

## What is exposed

- Per-colony apiary view (`src/farmbench/engine/observe-views.ts`, lines 3809-3813):
  `waterL`, `waterStressed`, and `enablingTool: 'manage_bees action=water'` when stressed.
- Colony projection (`src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`,
  lines 1249-1264): `waterL`, `waterStressed`, `forageDearthTicks`, `forageDearth`,
  `forageIndex`, `honeyGrade`, `nectarWindow`.
- Herd-care slice (`src/farmbench/engine/observe-views.ts`, lines 839-842): a farm-wide
  `waterStressed` boolean.
- `manage_bees` status (`src/farmbench/tools/livestock/registry-livestock-bees.ts`, lines
  183-200) returns each colony's `condition.waterL` and the projection.

## What is missing or inconsistent

- `waterL` in the status path is `entry.colony.waterL ?? 0`
  (`registry-livestock-bees.ts`, line 196), while the engine treats an unrecorded reserve
  as `COLONY_WATER_DEFAULT_L = 4` (`src/farmbench/engine/bees.ts`, line 85 and
  `consumeColonyWater`, line 130). The agent sees an empty tank when the engine has four
  litres (HWS-02).
- The dearth "floor" itself (`FORAGE_DEARTH_FLOOR = 0.3`,
  `src/farmbench/engine/apiary-quality.ts`, line 45) is not published; the agent sees a
  dearth boolean only after the grace window, plus a high-severity starvation alert
  (`src/farmbench/engine/bees.ts`, lines 956-963) that points at feeding rather than water.
- No remaining-days-of-water figure: the reserve is litres, the draw is a hidden constant.
- Water demand does not respond to heat, drought or colony size (HWS-04), so a hot dry
  period does not read as more water stress than a mild one.

## References

- Design intent: `lat.md/livestock.md#Apiary`, `lat.md/weather.md#Daily weather`.
- Source: `src/farmbench/engine/bees.ts#colonyWaterObservation`,
  `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`.
