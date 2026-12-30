# 2. Dating primitives

Prompt question: **do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock?**

## Contract

`lat.md/information-programs.md#Information dating` defines the fixed 365-day algebra:

- `infoDate(yearIndex, day)` rejects `yearIndex < 0` and `day` outside `1..365`.
- `addInfoDays(date, days)` converts `yearIndex * 365 + day - 1 + days` and wraps into the next year; it rejects negative offsets.
- `compareInfoDates` orders on that absolute day.
- `infoNotExpired` is inclusive: an item expiring today is still current.
- `offsetInfoDays` accepts signed offsets but clamps at absolute day zero.

## Source evidence

`src/farmbench/engine/info-state.ts`:

- `infoDate` (line 314), `addInfoDays` (325), `compareInfoDates` (337), `infoNotExpired` (342), `offsetInfoDays` (353).
- `addInfoDays` live callers: `imagery.ts#orderImagery` (imagery expiry), `tools/registry/info-advice.ts:652` (advice `expiresAt`), `consultation.ts` (arrival/expiry), `info-subscriptions.ts` (subscription expiry), `info-sensors.ts` (sensor lifetime), `market-advice.ts` (signal due/expiry), `scoring.ts`, `shop.ts`.
- `offsetInfoDays` live caller: `tools/registry/info-advice.ts:651` (`provisionalLabelDay = offsetInfoDays(current, -lagDays)`), carried into the `get_advice` response. This is the only caller, but it is live, not dead code.
- `compareInfoDates` live callers: `imagery.ts#imageryDaysToExpiry`, `market-advice.ts` (`dueAt`), `scoring.ts`, `sensor-irrigation.ts`.

## Runtime probe (seed 1, direct imports)

```
addInfoDays(0/365, 1)   -> {yearIndex:1, day:1}
addInfoDays(0/1, 364)   -> {yearIndex:0, day:365}
addInfoDays(0/1, 365)   -> {yearIndex:1, day:1}
offsetInfoDays(0/1, -5) -> {yearIndex:0, day:1}    (clamped at day zero)
offsetInfoDays(1/1, -1) -> {yearIndex:0, day:365}  (cross-year)
offsetInfoDays(0/14, -2)-> {yearIndex:0, day:12}
addInfoDays(0/1, -1)    -> throws RangeError("information day offset must be non-negative")
infoNotExpired(expires 0/14, current 0/14) -> true   (inclusive)
infoNotExpired(expires 0/14, current 0/15) -> false
compareInfoDates(1/1, 0/365) -> 1
```

An imagery order placed on day 1 with the satellite 14-day revisit stored `validUntilDay: 15, validUntilYearIndex: 0` and was treated as fresh through day 15.

## Verdict

**Works.** Both primitives implement the published 365-day algebra, wrap across the year boundary, clamp signed offsets at absolute day zero, and are used by live callers when advice and imagery are dated.

## Evidence

- `source-verified`: `src/farmbench/engine/info-state.ts#addInfoDays`, `#offsetInfoDays`, `#compareInfoDates`, `#infoNotExpired`; live callers listed above.
- `runtime-probed`: seed-1 direct function calls and the day-1 imagery order's `validUntilDay: 15`.
