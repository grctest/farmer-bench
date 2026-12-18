# Stage 1 - Orientation

Lens: can the agent see the frost picture before it acts? Evidence is
**source-verified** against current `src/`; no runtime probe was run.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts`, order
  1.5, phase `*`) publishes per-field `frostDamagePct` (line 711) and an
  advisory frost-escape projection with `predictedMaturityDay`,
  `frostEscapeMarginDays` and `frostRisk` (lines 892-905), derived from
  `frostEscapeProjectionFor` and the field's frost-pocket offset.
- `get_field_microclimate` (`observability.ts` lines 2375-2447) publishes each
  field's persisted profile, resolved location, **field-local** `tMinC`,
  `tMaxC`, rain and wind versus the regional signal, plus the spray/outdoor
  work-window verdict. This is the only field-local temperature read.
- `get_weather_forecast` (`registry/observe.ts` lines 497-559) gives 1-7 day
  regional point forecasts; a `weather_premium` subscription unlocks the
  detailed central-80% bands, and `get_climate` (`registry/advanced-systems.ts`)
  publishes the active regime and history.
- `get_events` (`registry/events.ts`) shows active frost events, which is what
  gates the field frost-pocket floor in `agronomy-field-weather.ts` lines
  142-146.
- `manage_water_ops action:status` (`registry/water-operations.ts` lines
  346-406) publishes retained frost arms, tonight's remaining capacity,
  active guards with survival factor, pivot/outlet state and water-ops alerts.
- `get_crop_guide` publishes stage/GDD mechanics (see
  `lat.md/tool-domains.md#Crop guide aliases`) and `get_notices` carries the
  `FROST_PROTECTION_RESULT` / `STOCK_WATER_FROZEN` notices.

## Gaps for an agent

- **No combined frost briefing or pre-damage alert.** The observation raises a
  `crop:frost:<field>` alert only after `frostDamagePct >= 0.2`
  (`observe-alerts.ts` lines 1337-1342) and a pumpkin-specific fruit alert; the
  only frost alert tied to arming is "Frost protection due" for an arm already
  bought (`water-operations.ts#waterOpsAlerts` lines 1092-1116). There is no
  "frost risk tonight" item with an enabling tool. (Medium)
- **Hardiness, the tender-crop list and the structural buffer are not
  published anywhere.** The agent must infer from docs and outcomes which
  crops are tender and how many degrees a greenhouse buys. (Low - L1)
- The field guard (`frostGuardOrdinal`/`frostGuardSurvivalFactor`) is only in
  the water-ops status, not in the field record, so the agent cannot see from
  `get_field_status` whether tonight's kill check will treat the field as
  guarded. (Low)
- Forecasts are regional: `get_weather_forecast` takes no field id, and
  `get_field_microclimate` shows only today's local weather, so a multi-day
  field-local frost outlook must be stitched by hand. (Medium - N3)

## Verdict

**Exposed but fragmented.** Every raw input exists (regional forecast, field
microclimate, events, guards, damage), but the frost chain has no single read
that turns them into a decision, and no pre-damage alert.
