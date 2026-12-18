# Stage 2 — Dating primitives

**Question:** do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock?

## What works (source-verified)

`src/farmbench/engine/info-state.ts`:

- `infoDate(yearIndex, day)` (lines 309–317) rejects `yearIndex < 0` and days outside 1..365.
- `addInfoDays(date, days)` (lines 320–329) computes `absolute = yearIndex*365 + day - 1 + days` and wraps with `Math.floor(absolute/365)` / `(absolute % 365) + 1`. Non-negative-integer input enforced. Example: `addInfoDays({yearIndex:0, day:360}, 14)` → absolute `373` → `{yearIndex:1, day:9}`. Correct.
- `compareInfoDates` (lines 332–334) orders on the same absolute coordinate; `infoNotExpired` (337–345) is inclusive (`current <= expiry`).
- `offsetInfoDays(date, days)` (348–357) accepts signed integers, clamps at absolute day zero, and returns a valid `InfoDate`.

Live callers of `addInfoDays` when artifacts are created:
- `imagery.ts#orderImagery` line 195 (`expiry = addInfoDays(orderDay, product.revisitDays)`), with `validUntilYearIndex` stamped (line 206).
- `tools/registry/info-advice.ts` lines 400 and 614 (`expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS = 3)`).
- `consultation.ts` lines 478/498, `info-sensors.ts` 122/158, `info-subscriptions.ts` 109, `market-advice.ts#makePendingAdviceRequest` 328–329, `shop.ts` 205/354/626, `scoring.ts` 372.

The docs' fixed 365-day algebra (`lat.md/information-programs.md#Information dating`, `lat.md/core-primitives.md#Calendar`) is faithfully implemented.

## What is broken / missing

- **F5 (low):** `offsetInfoDays` has exactly one production caller — `info-advice.ts` line 613 `provisionalLabelDay = offsetInfoDays(current, -lagDays)` — a display field (published line 754). It never reaches a gate or settlement, contrary to the doc's framing of it as the phase-relative dating authority for signals.
- No date-arithmetic defect was found; `addInfoDays` and `compareInfoDates` are correct and widely used.

## How to fix

Either make `offsetInfoDays` a real dating authority for backdated signal labels (with a consumer) or reclassify it as a display helper in `information-programs.md`. Exact symbol in [findings-and-fixes.md](findings-and-fixes.md#F5).
