# Stage 5 — Photoperiod

**Verdict: One-way brake only.** Day length can delay development on short days, but `Math.min(1, …)` makes every long day neutral, so planting to accelerate flowering into favourable light is impossible.

## Design intent

`lat.md/crops.md#Crop development` expects photoperiod to gate development; `lat.md/weather.md#Daily weather` carries the daily light signal; the persona expects day length to accelerate or delay flowering for sensitive crops.

## Traced caller chain

`agronomy.ts#quarterlyCropGdd:718-722` builds `{dayLengthHours: dayLengthHours(day, DAYLIGHT_LATITUDE_DEG), criticalDayLengthHours: WINTER_WHEAT_CRITICAL_DAY_HOURS, sensitivity: WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY}` → `phenology.ts#effectiveGddForDay:1003-1013` → `Math.min(1, photoperiodFactor(...))` → `phenology.ts#photoperiodFactor:944-962`.

## What works (source-verified)

- `photoperiodFactor` itself is bidirectional and bounded to `[0, 1 + sensitivity]` (`phenology.ts:960-961`); with sensitivity 0.5, a day twice the critical length can reach 1.5.
- `dayLengthHours` is correct astronomy (`agronomy.ts:641-656`); `[runtime-probed]` at the hardcoded latitude 42 it ranges 8.93–15.07 h, crossing the 12 h critical band twice a year.
- Gating is reachable only when `stand.vernalizationIncluded === true` or `cropId === 'winter_wheat'` (`agronomy.ts:703-705,523-525`); ungated crops stay byte-identical thermal.

## What is broken / missing for an AI agent (source-verified)

- `effectiveGddForDay` applies `Math.min(1, …)` (`phenology.ts:1006-1013`), discarding the function's `>1` ceiling. Since every summer day at 42° N exceeds 12 h, the factor is exactly 1 in the growing season; only short winter days slow a crop.
- Critical hours (12) and sensitivity (0.5) are hardcoded winter-wheat constants (`agronomy.ts:185-188`); no crop catalog row publishes `criticalDayLengthHours`, `photoperiodSensitivity` or a long-day/short-day response class, so a short-day-sensitive crop cannot be represented.
- No photoperiod field in `FieldObservation` (`observe.ts:702-824`), so an agent cannot see the gate before planting.

## How to fix

Allow the bounded ceiling for a catalog-declared long-day response while keeping `Math.min(1, …)` for short-day and ungated crops. Add `criticalDayLengthHours`, `photoperiodSensitivity` and `response: 'long'|'short'|'none'` to the crop catalog, thread them through `CropStand`, and replace the winter-wheat id/flag hardcode. Publish `photoperiodFactor` and `dayLengthHours` through `FieldObservation`. Add bidirectional seeded band tests (long-day acceleration and short-day delay) and retire `daylightResponseFactor`/`vernalizationFraction` aliases (`phenology.ts:964-967`) if they remain uncalled.
