# Stage 1 — Orientation

**Question:** does the agent see the cold forecast, wind-chill, herd status, feed/bedding reserves and housing capacity?

## Source-verified reads

- `get_observation` publishes `weather.tMinC`, `windMs`, per-herd `windChillC`, `coldDanger`, `nutrition.feedDaysRemaining`, `waterDaysRemaining`, `frozenWaterFraction` and `shelterKind` (`src/farmbench/engine/observe-views.ts:1450-1502,2102-2160,2200-2240`; `observe.ts:896-934`).
- `get_winter_ration` (`src/farmbench/tools/registry/field-work.ts:1301-1358`, order 24.9, read-only) returns `hayKgPerHeadDay`, `silageKgPerHeadDay`, `beddingKgPerHeadDay`, `frozenWaterFraction`, `iceBreakingHoursPerDay`, plus `enablingTool: 'manage_livestock'`, `heatingEnablingTool: 'manage_water_ops'`, `shelterEnablingTool: 'move_herd'`. It uses regime-aware `weatherForRunDay` for its default tMin (`:1319-1325`).
- `get_herd_status` (`foundation.ts:112`, handler :214-417) publishes `thermal.windChillC`, `coldDanger`, `coldThreshold`, `housingId`, occupancy and `reserves` via `reserveQualityReport` (`:227-238,308-316,393-417`).
- Housing placement is reachable through `move_herd` (`src/farmbench/tools/registry/housing.ts:282-376`).

## Gaps / broken

- `get_herd_status` derives weather from raw `dailyWeather(seed, day)` (`foundation.ts:219-225`), while the tick uses `weatherForRunDay({ climate, ... })` (`livestock.ts:379-386`). A cool regime can make the status under-report cold by ~2–3 °C.
- The status `newborn.beddingDry` uses a hard-coded 2-day window (`foundation.ts:444-447,455-460`), while the engine uses `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`). The agent can be told bedding is dry when the settlement already charges a shortfall.

**Verdict:** works but two read-surface inconsistencies. **Runtime-probed: none.**
