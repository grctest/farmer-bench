# Findings and fixes — stale-observation farmer

Evidence is source-verified file/symbol + live caller chains, or the stated `--seed 1` direct-observation sweep. No dispatcher probe was run.

## F1 (Medium) — Imagery confidence ignores installed sensors
`src/farmbench/engine/imagery.ts#orderImagery` lines 169/186–187 derives `noiseScale` and `confidence` only from `IMAGERY_PRODUCTS` noise/cloud risk. `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (lines 161–174) has live callers in scouting/weather/market tools (`field-work.ts:468`, `observe.ts:503`, `info-advice.ts:432/434`, `info-economy.ts:585/821`) but **none in imagery**. The observation can therefore flag a reading as stale while its published confidence never reflects a purchased sensor. Not runtime-probed (no installed sensor at opening).
**Fix:** import `weatherSensorMultiplier`/`sensorNoiseMultiplier` in `orderImagery` and fold the active multiplier into `noiseScale` (e.g. `noiseScale = baseNoise * (1 + cloudRisk) * sensorMultiplier`), then derive `confidence` from the adjusted scale. Keep the 0.15 floor from `info-sensors.ts` so confidence cannot hit 1.

## F2 (Low) — Stale alerts persist indefinitely at low severity
`src/farmbench/engine/imagery.ts#imageryAlerts` line 360 filters `days < 0 || days <= 2`, so an order lapsed by 5 days still produces a `low` "is stale" alert (`--seed 1` probe: `daysToExpiry -5`, severity low). The agent cannot tell a just-lapsed reading from one stale for months except by reading `daysToExpiry`.
**Fix:** keep the pre-expiry `medium` alert, but for `days < -2` emit a distinct id (e.g. `imagery:<id>:long_stale`) with an explicit "re-order required" message, or raise severity with lapse length. Preserve `enablingTool: 'order_imagery'`.

## F3 (Low) — End-of-year revisit window is silently shortened
`src/farmbench/engine/imagery.ts#orderImagery` line 194 sets `validUntilDay: Math.min(365, clock.day + profile.revisitDays)` with `validUntilYearIndex: clock.yearIndex` (line 195). An order on day 360 of a 14-day-revisit product is valid only 5 days, not 14; no cross-year extension is published.
**Fix:** allow `validUntilDay` to roll into the next year via `offsetInfoDays`/`addInfoDays` and store `validUntilYearIndex` from the result, or refuse an order when fewer than `revisitDays` remain with a clear code (e.g. `TOO_LATE_IN_YEAR`).

## What works (source-verified + probe)
- `info-state.ts#infoNotExpired` is inclusive (`<=`) with live callers in imagery, sensors, subscriptions, letters, machinery and advice reads.
- `offsetInfoDays` accepts signed offsets with a zero clamp; `addInfoDays` rejects negatives — two deliberately different helpers, both live.
- `imageryAlerts` fires **before** expiry (2 days), at expiry and after, always naming `order_imagery`; the suspected "after-expiry-only" seam is disproved.
- `orderImagery` derives validity from ordered date + revisit band; `applyImageryPrescription` settles real VRI multipliers and charges cash, with `order_imagery`/`soil_test` named on precondition failures.
- No stale or missing symbols in the cited paths.
