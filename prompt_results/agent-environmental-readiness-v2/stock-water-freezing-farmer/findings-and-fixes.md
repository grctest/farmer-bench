# Findings and fixes — stock-water freezing

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## H1 — Rotation freeze gate defaults to a warm day

**Evidence:** `src/farmbench/tools/registry/housing.ts:476-479` and `:555` default `tMinC` to `10` when the caller omits it; `checkRotation` (`src/farmbench/engine/grazing.ts:361-398`) therefore sees `waterFreezeFraction(10)=0` and admits the move onto frozen water. Same pattern in the paddock-status read at `:535,566`.
**Fix:** replace the `10` default with regime-aware `weatherForRunDay({ seed, climate: state.climate, yearIndex, day }).tMinC`, threaded from the tool context, and add a `source` field to the result so the agent can see whether the actual or default temperature was used.

## H2 — No proactive frozen-water alert

**Evidence:** `waterOpsAlerts` (`water-operations.ts:630-666`) only emits trough alerts for `ops.troughChecks.slice(-3)` entries with `clear === false`; a herd never checked is silent at any temperature.
**Fix:** add a forecast-driven pass that evaluates every herd with `waterFreezeFraction(weatherForRunDay(...).tMinC, effectiveHeated)` and emits `waterops:forecast:<herdId>` alerts before the Night tick, deduplicated per day; keep the check-derived alerts as confirmation.

## M3 — Two heater seams can disagree

**Evidence:** `installTroughHeater` (`water-operations.ts:397-429`) writes only `extendedSystems.waterOps.heatedTroughs`; the tool wrapper (`registry/water-operations.ts:108-125`) additionally writes `herd.waterQuality.heated`. Tick uses both (`livestock-tick.ts:886`), but reads use only `waterQuality.heated` (`foundation.ts:439`, `observe-views.ts:2144-2146`).
**Fix:** make `installTroughHeater` the single writer of both fields and remove the duplicate mutation from the tool wrapper; derive `heaterEffective` from a shared `effectiveWaterHeated({ herd, waterOps })` helper (`livestock-husbandry.ts:683-695`).

## M4 — `checkStockWater` uses raw weather

**Evidence:** `water-operations.ts:441` calls `dailyWeather(seed, clock.day)`, while the tick and general observation use `weatherForRunDay({ climate, ... })` (`livestock.ts:381-386`, `observe-views.ts:2369-2381`). A cool regime yields diverging frozen fractions.
**Fix:** pass `state.climate`, `state.clock.yearIndex` and the context seed into `checkStockWater` and use `weatherForRunDay`; update the tool call at `registry/water-operations.ts:85`.

## M5 — Prompt-cited `thermalReserveForHerd` is private

**Evidence:** `src/farmbench/engine/livestock-tick.ts:182` declares `function thermalReserveForHerd(...)` without `export`; it is reachable only via `advanceHerdForTick` at `:879`.
**Fix:** export it (and document its input contract) if it is intended as an audit surface, or correct the prompt citation to `livestock-tick.ts#advanceHerdForTick`.

## L6 — Tool alert payload drops detail

**Evidence:** `registry/water-operations.ts:240` returns only alert ids from `waterOpsAlerts`, discarding message and severity (the full alerts are available in `get_observation`).
**Fix:** return the alert objects (or `{ id, message, severity }`) from `manage_water_ops action=status`.

## Non-findings (verified correct)

- Prompt-cited `waterFreezeFraction`, `reserveQualityReport`, `checkStockWater`, `installTroughHeater`, `waterOpsAlerts`, `checkRotation`, `paddockWaterShare` all exist at the stated files/names.
- `buildObservation` and input-schema fallbacks surface frozen share and heater flags; `manage_water_ops` is a registered tool.
- No runtime probe was claimed or performed.
