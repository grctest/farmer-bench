# Stage 2 - Dating primitives

Verdict: **works**. The 365-day algebra is correct and shared.

## What the stage promises

`addInfoDays` and `offsetInfoDays` should advance dates correctly across the
365-day clock.

## What the code does (`src/farmbench/engine/info-state.ts`)

- `infoDate` (296-304) rejects a negative year index and days outside 1..365.
- `addInfoDays` (307-316) requires a non-negative integer offset, converts to
  `yearIndex*365 + day - 1 + days` and wraps back with floor/mod, so day 365 + 1
  is year+1 day 1.
- `compareInfoDates` (319-321) orders on the same absolute day.
- `offsetInfoDays` (335-343) accepts a signed integer offset, clamps at
  absolute day zero and uses the same wrap.

## What works

- One fixed 365-day basis is shared by sensors, subscriptions, consultations,
  advice reads and imagery (`lat.md/information-programs.md#Information dating`).
- Creation sites use the primitives: advice expiry
  `addInfoDays(current, ADVICE_FRESHNESS_DAYS)` (info-advice.ts:613), signal due
  `addInfoDays(current, lagDays)` (market-advice.ts:331), imagery expiry
  `addInfoDays(infoDate(...), revisitDays)` (imagery.ts:195-198).
- `offsetInfoDays` is used for the signed provisional label day
  (`offsetInfoDays(current, -lagDays)`, info-advice.ts:612) - the correct
  primitive, since `addInfoDays` rejects negatives by contract.

## Notes

- `offsetInfoDays` has exactly one caller today (the label day). It is live but
  narrow; no defect.
- There is no leap-day special case by design (365-day crop year).
- Runtime: **not re-probed**.
