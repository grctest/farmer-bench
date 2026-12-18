# Stage 1 - Orientation

## What works (source-verified)

- The observation weather block publishes relative humidity beside
  temperature, rain, wind and the work window
  (`src/farmbench/engine/observe-views.ts#projectWeatherView`, lines
  2280-2329); `relativeHumidityPct` comes from the regime-aware day read and
  falls back to `NEUTRAL_RELATIVE_HUMIDITY_PCT` only when no weather is seeded.
- `get_field_status` publishes per-field rain accumulators,
  `leafWetnessHours`, `infectionPressure` and the dry-bean
  `sclerotiniaPressure` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`,
  lines 655-705), plus `predictedFloweringDay` and its advisory projection.
- `get_disease_risk` is a free read of the persisted pressure with a
  treat/watch/clear band and `scout_field` as the enabling tool
  (`src/farmbench/tools/registry/quotes.ts#getDiseaseRisk`, lines 873-910).
- `get_zone_detail` publishes per-zone `pestLevel`/`diseaseLevel`
  (`observability.ts#getZoneDetail`, lines 1346-1347).
- `get_climate` gives the regime, and scouting history and the pest desk read
  from the same observation tail.

## Gaps for an agent

- **The reads are empty on the default zoned path.** Zone stands never carry
  `infectionPressure`/`leafWetnessHours`, and `zone.diseaseLevel` has no
  writer, so `get_field_status`/`get_zone_detail` show null disease state for
  zone-planted crops (N1 in `findings-and-fixes.md`).
- **The stand telemetry is conditional and sticky.** It is written only when
  pressure is positive and never cleared, so field status can show a stale
  pressure after a spray or a dry spell, and leaf wetness is absent whenever
  pressure is zero (N5).
- **Profile disclosure is not on `get_field_status`.** The previous version of
  this document said the readout carried `pestProfileDisclosure`; current
  code uses it in the field observation's `pestPressure` block
  (`observe-alerts.ts`, lines 3974-4005) and the forecast alert (line 2199),
  not in `get_field_status` (source-verified correction).
- The disease profile's leaf-wetness threshold and susceptible stages are not
  published in the field readout (Low; folded into N9's fix).

## Verdict

**Exposed but incomplete**: weather humidity is visible everywhere; stand
disease state is visible only for whole-field stands and can be stale.
