# Stage 1 — Orientation

**Question:** can the agent see temperature, rain, wind and the current forage index at each hive?

**Design intent:** `lat.md/livestock.md#Apiary` says `forageIndex`, `assessHiveSiting` and bloom bonuses ground apiary decisions; `lat.md/weather.md#Daily weather` is the seeded source.

**Source-verified surfaces (no runtime probe run):**
- `src/farmbench/tools/registry/foundation.ts:136` registers `get_apiary_quality` (apiary domain); its payload derives `honeyGrade`, `buyerStanding`, `extractionLabour`, `varroaSeasonFactor`, `splitReady`, `winterRisk` from engine helpers.
- `src/farmbench/engine/observe.ts:978` declares per-apiary `forageIndex?: number`; `src/farmbench/engine/observe-views.ts:2295-2310` populates it from `forageIndex({tMaxC, tMinC, windMs, precipMm, blooming: apiaryBloomActive(clock.day), smokeIndex, droughtSeverity})`.
- `observe-views.ts:2311-2322` publishes the calibrated `bloomCalendar` with `active` flags.
- `src/farmbench/engine/bees.ts:865` — the daily system uses `weatherForRunDay({seed, climate, yearIndex, day})`, so observation and settlement share the same weather truth.

**Assessment:** Fully exposed. At each hive the agent sees a graded forage index (0..1) and the active bloom windows, plus the raw weather in the general observation. No runtime probe was executed.

**Fix:** none for orientation.
