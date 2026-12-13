# Stage 2 - Date arithmetic

Trace `infoNotExpired` and `offsetInfoDays` and the boundary they use.

## Contract

`lat.md/information-programs.md#Information dating`: a fixed 365-day algebra;
`infoNotExpired` is **inclusive** (an item expiring today is still current);
`offsetInfoDays` accepts signed offsets but clamps at absolute day zero.

## What the source shows (verified)

`src/farmbench/engine/info-state.ts`:

- `infoDate` (`:294-304`) rejects negative year indices and days outside 1..365.
- `addInfoDays` (`:306-316`): `absolute = yearIndex * 365 + day - 1 + days`,
  wraps into the next year; rejects negative offsets.
- `compareInfoDates` (`:318-321`): absolute-day difference.
- `infoNotExpired` (`:323-332`):
  `current.yearIndex * 365 + current.day <= expiresYearIndex * 365 + expiresDay` -
  the equality case is **not expired**, matching the doc.
- `offsetInfoDays` (`:334-344`): signed, `Math.max(0, ...)` clamps at day zero,
  then the same wrap.

Live callers (verified with a repo-wide symbol search): `infoNotExpired` is
used by sensors (`info-sensors.ts:161`), subscriptions
(`info-subscriptions.ts:132`), imagery (`imagery.ts:97`), advice
(`info-advice.ts:222,411`), market advice (`market-advice.ts:221`),
consultations (`consultation.ts:1146`), machinery reads
(`machinery.ts:1034`) and alert code (`observe-alerts.ts:2823`).
`offsetInfoDays` has a live caller at `info-advice.ts:612` (a negative lag
offset for the provisional label day).

## Assessment

The arithmetic is one implementation shared by every dated artifact, and the
inclusive boundary matches the published contract. The clamp in
`offsetInfoDays` is documented; for a lag larger than the current absolute day
the label saturates at year 0 day 1 rather than a negative date, which is the
only representable choice.

## Verdict

**Correct.** No finding in this stage.
