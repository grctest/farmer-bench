# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` publishes crop, stage, hardened frost state and the field's
  protected-structure buffer (`frostBufferC(field)`), and `get_climate` the
  regime; `get_weather_forecast` gives 1-7 day tMin bands with confidence
  intervals.
- `FROST_TENDER_CROPS` is derived from the single hardiness table
  (`FROST_CROP_HARDINESS_C`), so the crop list the agent sees is the same one
  every gate uses.
- Active frost events are visible through the event tools.

## Gaps for an agent

- No combined frost briefing: the agent must intersect the forecast tMin band,
  crop hardiness, stage and guard state itself. The observation has no
  "frost risk tonight" item with an enabling tool (Medium).
- The hardiness table is engine-owned and not published per crop in the crop
  guide (Low).

## Verdict

**Exposed and functional** for the raw inputs.
