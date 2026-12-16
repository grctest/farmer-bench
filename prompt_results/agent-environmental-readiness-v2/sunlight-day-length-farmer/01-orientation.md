# Stage 1 - Orientation

## What works (source-verified)

- Day length is computed from a fixed latitude and the 365-day calendar
  (`src/farmbench/engine/agronomy.ts#dayLengthHours(day, DAYLIGHT_LATITUDE_DEG)`;
  the formula lives in `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours`).
- The daily record carries solar radiation and temperatures
  (`src/farmbench/engine/weather.ts#DailyWeather`), and `get_field_status`
  publishes GDD progress, stage, stand GDD target and the vernalization fields
  (per `lat.md/crops.md#Crop development`).
- Crop base/upper temperatures come from the catalog and are visible through
  `get_crop_guide`.

## Gaps for an agent

- Latitude is a hard-coded constant (`DAYLIGHT_LATITUDE_DEG`, 42 N) while the
  anchor station is 42.03 N (`AMES_ANCHOR.latitudeDeg`); the readout does not
  name the latitude or the day-length formula's basis, so an agent cannot tell
  which location's photoperiod it is planning against (Low).
- No tool publishes today's day length beside the crop's critical day length
  before planting; the agent has to know the engine constant (Medium, shared
  with stage 5).

## Verdict

**Exposed and functional** for the physical inputs; photoperiod context is thin.
