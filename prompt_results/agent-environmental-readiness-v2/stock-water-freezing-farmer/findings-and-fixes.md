# Findings and fixes — stock-water freezing

Severity: **H** = agent can be misled into fatal exposure, **M** = inconsistent seams/weather, **L** = polish. All 6 findings are `[source-verified]`; no runtime probe was performed. **No previously reported finding was resolved** — all six still reproduce.

## H1 — Rotation freeze gate defaults to a warm day

**Evidence** `[source-verified]`: `tools/registry/housing.ts:476-478` defaults `tMinC` to `10` when the caller omits it, and `numberArg(input, 'tMinC', 10)` at `:555,595`. `checkRotation` (`grazing.ts:361-398`) therefore sees `waterFreezeFraction(10) = 0` and admits the move onto frozen water; the paddock-status read uses the same default (`:535,566`).

**Fix:** replace the `10` default with regime-aware `weatherForRunDay({ seed, climate: state.climate, yearIndex, day }).tMinC` threaded from tool context, and add a `source` field showing actual vs default temperature.

## H2 — No proactive frozen-water alert

**Evidence** `[source-verified]`: `waterOpsAlerts` (`water-operations.ts:630-666`) emits frost-arm alerts and trough alerts only for `ops.troughChecks.slice(-3)` entries with `clear === false`. A herd never checked is silent at any temperature. (The frost-arm branch is new since the prior audit but does not cover forecast freeze for unchecked herds.)

**Fix:** add a forecast-driven pass evaluating every herd via `waterFreezeFraction(weatherForRunDay(...).tMinC, effectiveHeated)`, emitting `waterops:forecast:<herdId>` alerts before the Night tick, deduplicated per day.

## M3 — Two heater seams can disagree

**Evidence** `[source-verified]`: `installTroughHeater` (`water-operations.ts:397-429`) writes only `extendedSystems.waterOps.heatedTroughs`; the tool wrapper (`tools/registry/water-operations.ts:100-125`) additionally writes `herd.waterQuality.heated` and `frozenFraction: 0`. The tick checks both (`livestock-tick.ts:886`), but reads use only `waterQuality.heated` (`foundation.ts:439`, `observe-views.ts:2144-2146`). Two writers can drift.

**Fix:** make `installTroughHeater` the single writer of both fields, remove the duplicate mutation from the wrapper, and derive `heaterEffective` from a shared `effectiveWaterHeated({ herd, waterOps })` helper.

## M4 — `checkStockWater` uses raw weather

**Evidence** `[source-verified]`: `water-operations.ts:441` calls `dailyWeather(seed, clock.day)`, while the tick and `buildObservation` use `weatherForRunDay({ climate, ... })` (`livestock.ts:377-386`, `observe-views.ts:2413-2421`). A cool regime yields a diverging frozen fraction.

**Fix:** pass `state.climate`, `state.clock.yearIndex` and the context seed into `checkStockWater` and use `weatherForRunDay`; update the tool call at `tools/registry/water-operations.ts:85`.

## M5 — Prompt-cited `thermalReserveForHerd` is private

**Evidence** `[source-verified]`: `livestock-tick.ts:182` declares `function thermalReserveForHerd(...)` without `export`; it is reachable only through `advanceHerdForTick` (`:879`). The prompt cites it as an audit surface.

**Fix:** export it with an input-contract doc, or correct the prompt citation to `livestock-tick.ts#advanceHerdForTick`.

## L6 — Tool alert payload drops detail

**Evidence** `[source-verified]`: `tools/registry/water-operations.ts:240` returns only alert ids from `waterOpsAlerts`, discarding `message` and `severity` (full alerts are in `get_observation`).

**Fix:** return the alert objects (or `{ id, message, severity }`) from `manage_water_ops action=status`.

## Previously reported, now resolved

**None.** All six prior findings still reproduce. One partial improvement is noted under H2 (frost-arm alerts were added), but it does not close the proactive-forecast gap. The prior "verified correct" set holds: `waterFreezeFraction`, `reserveQualityReport`, `checkStockWater`, `installTroughHeater`, `waterOpsAlerts`, `checkRotation`, `paddockWaterShare` all exist at the stated names; `buildObservation` and schema fallbacks surface frozen share and heater flags; `manage_water_ops` is registered.

## Verified correct (not findings)

- `water-operations.ts:212-215` derives effective heating from both seams (`heatedTroughs` and `waterQuality.heated`), and `livestock-tick.ts:886` uses it in settlement.
- `waterFreezeFraction` is seeded/deterministic through `dailyWeather` and reduces drinkable share.
- No live model provider was invoked; no runtime probe was claimed.
