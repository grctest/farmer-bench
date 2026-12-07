# Stage 1 — Orientation

Does the agent see GDD progress, predicted flowering date, and heat/dryness
outlook?

## What is supposed to happen

`lat.md/crops.md` → "Crop development" and `lat.md/weather.md`: field status
exposes GDD progress, stage, the advisory predicted flowering day, and a heat /
dryness outlook so the agent can act before anthesis.

## What the code does

- `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` projects flowering
  from planting using `CALIBRATED_DAILY_GDD` (advisory, per `crops.md`).
- `floweringHotDays` is persisted on the stand and exposed at
  `src/farmbench/tools/registry/observability.ts:674` and
  `observe-views.ts:2431-2433`.
- Weather outlook: `DailyWeather.tMaxC` and `dryStreakDays`
  (`src/farmbench/engine/weather.ts#DailyWeather`), forecast intervals in
  `weather.ts`.
- Alerts: `src/farmbench/engine/observe-alerts.ts:1233` raises a heat/shatter
  notice once `floweringHotDays >= 2`.

## What works

- The agent can read GDD, stage, hot flowering days, and a forecast max
  temperature; an alert fires after two hot flowering days.
- The flowering forecast is explicitly labelled advisory, so it is not mistaken
  for a booking.

## Gaps for an AI agent

- The alert fires *after* two hot days (loss already accruing), not before the
  forecast heat window; there is no pre-anthesis warning. (See F-05.)
- The predicted flowering day uses a constant GDD rate, not realized weather, so
  it drifts from the stage the tick assigns.

## Fix direction

- Emit a pre-flowering heat warning from the forecast when the projected
  anthesis window overlaps a hot spell.
