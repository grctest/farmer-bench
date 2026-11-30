# Findings and fixes — stock-water-freezing farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: stock-water freezing, heaters, reserves and rotation.

## Current findings

### F1 — High [S] Rotation tools default `tMinC` to a warm day
`tools/registry/housing.ts:492-496,571,611` sets `tMinC = 10` when the caller omits it, then calls `checkRotation(..., { tMinC })`. `waterFreezeFraction(10) = 0`, so the freeze gate never fires for a native caller; an accurate `tMinC = -15` does return `WATER_FROZEN`. **Fix:** thread regime-aware `weatherForRunDay(...).tMinC` from tool context and add a `tMinCSource: 'forecast' | 'default'` field. **Positive regression:** a hard-freeze day blocks a move onto an unheated paddock via the rotation tool. **Negative regression:** a mild day with a heated trough allows the move.

### F2 — High [S] No proactive frozen-water alert for an unchecked herd
`waterOpsAlerts` (`water-operations.ts:721-749`) emits due frost-arm alerts and trough alerts only for recent `troughChecks` with `clear === false`; a herd never checked is silent at any temperature. **Fix:** add a forecast pass over all herds using `waterFreezeFraction(weatherForRunDay(...).tMinC, effectiveWaterHeated(...))`, emitting `waterops:forecast:<herdId>` before the Night tick, deduplicated per day. **Positive regression:** a hard freeze produces a forecast frozen-water warning before any head loss. **Negative regression:** a mild day produces no such warning.

### F3 — Medium [S] Two heater writers and a raw reader can disagree
`installTroughHeater` (`water-operations.ts:397-429`) writes `waterOps.heatedTroughs`; the tool wrapper (`tools/registry/water-operations.ts:108-120`) also writes `herd.waterQuality.heated`/`frozenFraction`. Settlement reads both (`livestock-tick.ts:886`), and `effectiveWaterHeated` (`livestock-husbandry.ts:685-695`) unifies some readers, but `foundation.ts:315` still calls `waterFreezeFraction(tMinC)` without heating. **Fix:** make `installTroughHeater` the single writer of both fields and route every read through `effectiveWaterHeated`. **Positive regression:** installing one heater yields the same frozen share in tool, observation and settlement. **Negative regression:** no heater leaves the share unchanged in all three.

### F4 — Medium [S] `checkStockWater`/`waterSystemStatus` use raw weather while settlement uses regime-aware weather
`checkStockWater` (`water-operations.ts:441`) and `waterSystemStatus` (`:218`) call `dailyWeather(seed, day)`; the nightly tick (`livestock.ts:377-386`) and observation (`observe-views.ts:2144`) use `weatherForRunDay`. Under a cool/warm regime the tool-reported frozen fraction diverges from the value that settles mortality. **Fix:** thread seed/climate/yearIndex into both tools and switch to `weatherForRunDay`. **Positive regression:** a cool regime shifts the tool-reported frozen share to match settlement. **Negative regression:** a neutral regime leaves the two equal.

### F5 — Medium [S] `thermalReserveForHerd` is module-private
`function thermalReserveForHerd(...)` (`livestock-tick.ts:182`) has no `export`; it is reachable only through `advanceHerdForTick` (`:879`), while the prompt names it as an audit surface. **Fix:** export the helper with a documented input contract, or correct the prompt citation to `advanceHerdForTick`. **Positive regression:** an auditor can call the named helper directly. **Negative regression:** existing tick behavior is unchanged.

### F6 — Low [S] Tool status returns alert IDs only
`manage_water_ops action=status` maps `waterOpsAlerts(state)` through `.map((a) => a.id)` (`tools/registry/water-operations.ts:240`), discarding message and severity carried in observation (`observe-views.ts:2685`). **Fix:** return `{ id, message, severity }` objects. **Positive regression:** the status action returns structured alerts. **Negative regression:** an alert-free herd returns an empty list.

## Partially improved, not resolved

- `effectiveWaterHeated` (`livestock-husbandry.ts:685-695`) is live and settlement reads both heater seams (`livestock-tick.ts:886`); the published counterfactual lens (`lifecycle-drivers-environmental.ts:852`, `docs/reference/scripted-year-baseline.json`) is live [A]. Neither closes F1–F6.

## Verified working (not findings)

`waterFreezeFraction` (`livestock-reserves.ts:100-110`) is deterministic and heated-aware; `reserveQualityReport` reduces usable water/feed with explicit head-loss settlement; `installTroughHeater`/`checkStockWater` are real paid state mutations; `checkRotation` respects an accurate `tMinC` and returns `WATER_FROZEN`; `buildObservation` and schema fallbacks surface frozen share and heater flags. No runtime probe or artifact regeneration.
