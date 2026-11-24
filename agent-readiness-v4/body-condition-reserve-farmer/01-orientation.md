# 01 — Orientation (v4, seed 1)

**Works now (fixed).** Probe: `get_herd_status` on seed 1 returned the opening 60-head herd with `waterReserveL` present, `bcsTrend` present, `reserves` present, and `waterQuality.frozenFraction: 0.43` — derived from live weather via `dailyWeather(seed, day).tMinC` (`src/farmbench/tools/registry/foundation.ts:194-201,248`). This closes v3 F-02: water reserve, trend, and cover are now visible where the agent looks, and freeze is no longer hardcoded to 0.

**Citations.** `src/farmbench/tools/registry/foundation.ts#herdStatus:185-274` — `waterReserveL` at `:190,269`, `reserves` (from `reserveQualityReport`) at `:202-210,270`, `bcsTrend(herd.conditionScoreHistory ?? [])` at `:271`, freeze at `:248`.

**Still missing.** The primary observation's `allAlerts` (`src/farmbench/engine/observe-views.ts:1757-1784`) has no dedicated reserve/condition alert, so the agent must still call `get_herd_status` unprompted to see the numbers (F-05). Probe-confirmed F-02; F-05 source-verified, runtime not re-probed.
