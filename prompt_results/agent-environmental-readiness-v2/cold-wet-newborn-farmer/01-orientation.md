# Stage 1 - Orientation

Re-audit: static source read, no runtime probe.

## What works (source-verified)

- Daily weather carries `tMinC`, `tMaxC` and `precipMm`
  (`src/farmbench/engine/weather.ts#DailyWeather`, `#dailyWeather`), and
  `get_weather_forecast` returns 1-7 day point forecasts with coarse bands
  (`src/farmbench/tools/registry/observe.ts` lines 497-569).
- `get_herd_status` publishes head, care ages (`careStatus`), bedding dryness
  from the shared ordinal authority (`beddingDryFor`,
  `src/farmbench/tools/registry/foundation.ts` lines 380-383), shelter kind and
  a `newborn` card with cold-wet risk (`assessColdWetNewborn`, lines 639-657).
- Herd observations carry `beddingDry`, `newbornHead`, `coldWetRisk`, the
  welfare band and the herd detail view
  (`src/farmbench/engine/observe-views.ts` lines 4042-4079, 4200-4233).
- Microclimate settings are persisted on the herd and settable:
  `manage_livestock action=microclimate` (`brooderTempC`, `creepZoneWarmed`,
  `predatorProofed`, `airflowHours`) in
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` lines
  1183-1306, and `manage_livestock action=shelter` (priced open/windbreak/
  shelter/barn) in `src/farmbench/tools/livestock/registry-livestock-followups.ts`
  lines 996-1066.

## Gaps for an agent

- The exposure-versus-protection view is scattered and incomplete. Brooder
  temperature, creep warmth and predator proofing appear in **no** observation
  field (`observe.ts`, `observe-views.ts`, `observe-alerts.ts` contain no
  brooder/creep reads); the only readout is the raw herd dump from
  `manage_livestock action=inspect` (Medium - see N7).
- Three bedding readers disagree (2-day raw, 7-day raw, 7-day ordinal), so the
  agent cannot trust the bedding flag (High - H1).
- The `newbornHead` the agent sees is the year-scoped colostrum counter, not a
  live cohort, and its window state is not published (High - N1).
- `predatorProofed` and `airflowHours` are advertised in the tool description
  but absent from the provider schema (Medium - N5).
- There is no cold-snap alert that points at brooders, creep zones or bedding
  before losses land; the only cold-wet alert is same-day and uses the bare
  `manage_livestock` enabling tool (`src/farmbench/engine/observe-alerts.ts`
  lines 1805-1813).

## Verdict

**Exposed, but fragmented and partly stale.** The raw state and the mutation
tools exist; the decision view an agent needs (current protection, live newborn
head, forecast-driven action) does not.
