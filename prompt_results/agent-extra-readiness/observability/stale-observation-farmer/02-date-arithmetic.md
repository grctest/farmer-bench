# 02 — Date arithmetic

## Scope

Trace `infoNotExpired` and `offsetInfoDays` to see how validity is computed,
including the inclusive boundary and cross-year behaviour.

## What the docs promise

- `lat.md/information-programs.md#Information dating`: every dated artifact
  shares one fixed 365-day algebra. `infoDate` rejects year indices below 0 and
  days outside 1..365; `addInfoDays` converts
  `yearIndex * 365 + day - 1 + days` and wraps into the next year;
  `compareInfoDates` orders on that absolute day; **`infoNotExpired` is
  inclusive, so an item expiring today is still current**; `offsetInfoDays`
  accepts signed offsets but clamps at absolute day zero.

## What the code does (source-verified)

- `src/farmbench/engine/info-state.ts#infoDate` (line 314) throws a
  `RangeError` for a negative or non-integer year index and for a day outside
  1..365.
- `src/farmbench/engine/info-state.ts#addInfoDays` (line 325) rejects negative
  offsets and wraps using `Math.floor(absolute / 365)` /
  `(absolute % 365) + 1`.
- `src/farmbench/engine/info-state.ts#compareInfoDates` (line 337) returns
  `left - right` on `yearIndex * 365 + day`.
- `src/farmbench/engine/info-state.ts#infoNotExpired` (line 342) returns
  `currentAbs <= expiryAbs` — **inclusive** at the expiry day.
- `src/farmbench/engine/info-state.ts#offsetInfoDays` (line 353) accepts a
  signed integer and clamps with `Math.max(0, …)`.
- Live callers of `infoNotExpired`: `imagery.ts#imageryFresh` (line 95),
  `info-sensors.ts#activeSensors` (line 174), `info-subscriptions.ts`
  (line 132), `consultation.ts#consultationIsFresh` (line 1400),
  `market-advice.ts#adviceSignalFresh` (line 250),
  `info-state.ts#activeAdviceReads` (line 253), `info-advice.ts#staleRead`
  (line 254) and the subscription readout (line 444), `machinery.ts` (line
  1060), `observe-alerts.ts` (line 3454).
- Live caller of `offsetInfoDays`: `tools/registry/info-advice.ts:651`
  (`provisionalLabelDay = offsetInfoDays(current, -lagDays)`), consumed at
  line 807. It is **not** used by the imagery validity path, which uses
  `addInfoDays` plus `infoNotExpired` only.

## Probe evidence (`--seed 1`)

`probes/probe-02-date-arithmetic.seed1.ts` (output
`probe-02-date-arithmetic.seed1.out`) exercises the helpers directly:

| Check | Result |
|---|---|
| `infoNotExpired(expires day 15, day 14 / 15 / 16)` | `true` / `true` / `false` |
| cross-year expiry (year 1 day 5) at day 365, y1d5, y1d6 | `true` / `true` / `false` |
| `addInfoDays(day 360, +10)` | `{yearIndex: 1, day: 5}` |
| `addInfoDays(day 1, +14)` | `{yearIndex: 0, day: 15}` |
| `compareInfoDates` same / next day / year wrap | `0` / `1` / `1` |
| `offsetInfoDays(day 1, -14)` | `{yearIndex: 0, day: 1}` (clamped at zero) |
| `offsetInfoDays(day 1, +400)` | `{yearIndex: 1, day: 36}` |
| `infoDate(-1, 1)` / `infoDate(0, 366)` / `addInfoDays(day 1, -1)` | all throw `RangeError` |

## Verdict

**Pass.** `infoNotExpired` is inclusive at the expiry day and cross-year
correct; `offsetInfoDays` is signed and clamped at day zero. The imagery
freshness path (`imageryFresh` / `imageryDaysToExpiry`) composes the same
helpers, so validity is one algebra with no parallel implementation. No
zero-caller helper was found.

