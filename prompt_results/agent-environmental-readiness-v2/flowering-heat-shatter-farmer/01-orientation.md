# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` publishes GDD progress, stage, stand GDD target, the
  predicted flowering date (`predictedFloweringDayFor`, marked advisory per
  `lat.md/crops.md#Crop development`), and once hot days accrue,
  `floweringHotDays` (agronomy telemetry line 1973).
- `get_climate` gives the regime; `get_weather_forecast` gives 1-7 days with
  temperature bands, which is the only heat outlook.
- Harvest outlook is exposed through field status for maturity/moisture.

## Gaps for an agent

- The forecast horizon (7 days) is shorter than the window in which a flowering
  date can still be steered, and the predicted flowering date is not
  weather-updated, so the two reads cannot be joined reliably (Medium, shared
  with stage 3).
- No alert names "flowering heat risk in the forecast" - the agent must compare
  the band with the crop's threshold, which is not published (Low).

## Verdict

**Exposed and functional** for stage and GDD; heat-risk orientation is thin.
