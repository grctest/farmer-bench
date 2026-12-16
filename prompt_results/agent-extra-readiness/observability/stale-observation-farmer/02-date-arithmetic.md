# Stage 2 - Date arithmetic

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/info-state.ts`:

- `infoDate(yearIndex, day)` rejects year indices below 0 and days outside 1..365 (infoDate, info-state.ts:...);
- `addInfoDays` converts to `yearIndex * 365 + day - 1 + days` and wraps into the next year;
- `offsetInfoDays(date, days)` accepts signed offsets and clamps at absolute day zero (info-state.ts:340-...);
- `compareInfoDates` orders on the absolute day;
- `infoNotExpired(date, now)` is inclusive: an item expiring today is still current (info-state.ts:329-...; `lat.md/information-programs.md#Information dating`).

Live callers of `infoNotExpired` span consultation (consultation.ts:1217), imagery (imagery.ts:97), sensors (info-sensors.ts:179), subscriptions (info-subscriptions.ts:132), market advice (market-advice.ts:218), observation alerts (observe-alerts.ts:3038), the advice tool (info-advice.ts:222, 412) and machinery (machinery.ts:1025), so the algebra is shared.

## What is broken or missing

- The inclusive boundary means an artifact is usable *on* its expiry day; an agent that treats "valid until day D" as exclusive would act one day early - the semantics are documented but not surfaced in tool output.
- `offsetInfoDays` clamps at zero instead of rejecting a negative date, so a caller with a too-large negative offset silently gets day 0 rather than an error.

## Fix

- Publish `validThroughDay` (inclusive) in artifact observations and reject offsets that would go before absolute day zero.
