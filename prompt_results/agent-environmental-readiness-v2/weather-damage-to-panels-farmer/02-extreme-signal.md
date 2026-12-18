# Stage 2 — Extreme signal

Question: can hail, derecho and blizzard actually occur with real intensity?

Status vs previous audit: unchanged in substance. Extremes are default-enabled, but the
declared triggers are still metadata and the extreme pack still does not gate the hazards.

## What works

- **source-verified** `CALIBRATED_EXTREMES`
  (`src/farmbench/engine/calibrated-weather.ts:319-403`) declares derecho, major flood,
  severe drought, heat dome, severe hail, late spring frost, early autumn freeze and
  blizzard with return-interval and severity bands.
  `DEFAULT_ENABLED_EXTREME_PACK` contains every id (`calibrated-weather.ts:451-452`) and
  `extremeEnabled` is a membership check (`455-460`).
- **source-verified** catalog probabilities are non-zero (hail 0.20, derecho 0.057,
  blizzard 0.25, storm 0.35, winter storm 0.12, flood 0.08), so every structure-damaging
  hazard is reachable in one 365-day run (`src/farmbench/catalog/data/events/events.json`).
- **source-verified** `eventSeverityMagnitude` maps low/medium/high to 0.4/0.7/1 and clamps
  compound amplification to 1 (`src/farmbench/engine/events.ts:435-453`), and
  `compoundEventFactor` caps at 2 (`events.ts:1444-1450`).
- **source-verified** the heat dome is a real seeded arm: `heatDomeArmedForYear` rolls
  `extremeAnnualProbability('heat_dome')` and `extremeEnabled('heat_dome', pack)`
  (`events.ts:648-658`), with a hot-day-streak gate (`events.ts:791-796`).

## Gaps

- **N2 [Medium]** `enabledExtremePack` gates only `heat_dome`. Every other catalog event
  rolls from `definition.annual_probability` (`events.ts:774-814`), and `armCatalogEvent`
  ignores the pack (`events.ts:357-394`). `get_extreme_outlook` still reports
  `enabled: extremeEnabled(eventId, pack)` (`src/farmbench/tools/registry/events.ts:136`),
  so the agent can be told hail is disabled while hail still occurs.
- **N1 [Medium]** `get_extreme_outlook` cannot receive `eventId` or
  `includeDeclaredTrigger` through its closed fallback schema
  (`src/farmbench/tools/input-schema-fallbacks.json`; `src/farmbench/tools/registry.ts:346-389,455-465`),
  even though the handler reads both (`registry/events.ts:109-121,170-185`) and
  `lat.md/weather.md` promises the declared-trigger fields. Extreme ids also differ from
  catalog event ids (`severe_hail` vs `hail`, `major_flood` vs `flood`,
  `late_spring_frost` vs `frost`, `early_autumn_freeze` vs `cold_snap`), so `triggered`
  would stay false even if the argument were accepted.
- **N10 [Low]** Declared triggers stay aspirational: `derecho` "wind over 75 mph" and
  `heat_dome` "35 C for 5 July days" are unreachable under the live generator
  (`aspirationalExtremeIds`, `calibrated-weather.ts:433-437`). Live enforcement of the July
  heat window and a derecho wind band is opt-in (`events.ts:818-832`) and the bands are
  provisional, not calibrated (`lat.md/weather.md`). The hail/derecho/blizzard severity
  bands are never consumed.

## Fix

- Gate catalog events by their extreme id (N2) or redocument the pack as heat-dome-only and
  stop reporting `enabled` for others.
- Add a hand-written `get_extreme_outlook` schema with `eventId` and
  `includeDeclaredTrigger`, and map extreme ids to catalog event ids (N1).
- Either consume `CALIBRATED_EXTREMES` severity bands in the damage path with a calibration
  source, or mark them metadata-only (N10).
