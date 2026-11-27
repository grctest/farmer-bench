# Stage 1 — Orientation

**Question:** can the agent see the bloom calendar, crop bloom stage and current nectar window?

**Source-verified surfaces (no runtime probe run):**
- `src/farmbench/tools/registry/foundation.ts:136` registers `get_apiary_quality`; `get_field_status` is in the observability group (`tool-catalog.md#Observation and memory`, order 1.5).
- `src/farmbench/engine/observe-views.ts:2295-2310` publishes `forageIndex`; `:2311-2322` publishes `bloomCalendar` as `{startDay, endDay, active}` from `APIARY_BLOOM_CALENDAR`.
- `src/farmbench/engine/bees.ts:562-571` — `apiaryBloomActive(day)` converts month/day bounds to run days (`(month-1)*30 + day`) with wrap-around support; `observe-views.ts:2254,2302` uses it in apiary and field views.
- `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` gives a forecast flowering day in `FieldObservation`/`get_field_status` (`lat.md/crops.md:21`), so crop anthesis can be planned ahead.
- `src/farmbench/engine/apiary-quality.ts:754-798` — `bloomBonusForField` reads live `cropStand.stage`, `BLOOM_CROPS` and `lastForageCut` stamp.

**Assessment:** Bloom windows and the current active window are visible in `get_observation`; crop stage is visible via `get_field_status`. The **cut-regrowth blackout window is not published** — the agent sees `forageIndex` drop but not the 45-day reason. See F2.

**Fix:** add `nectarWindow: {active, cropId, stage, cutBlackoutUntilDay}` to the apiary/field observation.
