# Stage 2 - Date arithmetic

**Verdict: WORKS.** Validity is one inclusive 365-day algebra shared by imagery,
sensors, subscriptions, advice, consultations and market advice. One low-severity
inconsistency exists in how day counts are converted to expiry dates.

**Evidence:** source-verified; committed-artifact (`contractors-lawyer.test.ts` read as text).
**Design reference:** `lat.md/information-programs.md#Information dating`
(information-programs.md:59-65), which states the inclusive semantics.

## What works

`src/farmbench/engine/info-state.ts` is the single dating authority:

- `infoDate(yearIndex, day)` (info-state.ts:309-317) rejects a negative or
  non-safe year index and a day outside `1..365`.
- `addInfoDays(date, days)` (info-state.ts:320-329) converts to
  `yearIndex * 365 + day - 1 + days`, floors into the year and wraps into the
  next one; it rejects negative offsets.
- `compareInfoDates(left, right)` (info-state.ts:332-334) subtracts the same
  absolute-day coordinates, so it is a true ordering with no off-by-one.
- `infoNotExpired(record, current)` (info-state.ts:337-345) returns
  `current <= expiry` - inclusive, so an artifact is current through its whole
  expiry day. The design doc says exactly that ("an item expiring today is
  still current").
- `offsetInfoDays(date, days)` (info-state.ts:348-357) accepts signed offsets
  and clamps the result at absolute day zero.

Live callers of `infoNotExpired` (grep of `src/`): `info-sensors.ts:179`
(`activeSensors`), `info-subscriptions.ts:132` (`activeSubscriptions`),
`info-state.ts:253` (`activeAdviceReads`), `imagery.ts:97` (`imageryFresh`),
`market-advice.ts:218` (`adviceSignalFresh`), `consultation.ts:1217` (request
freshness), `info-advice.ts:222` and `:412` (advice reads),
`observe-alerts.ts:3038` (stale-advice alert) and `machinery.ts:1017`
(equipment recommendation freshness). A bug here really is one fix everywhere.

`offsetInfoDays` has a live caller in
`src/farmbench/tools/registry/info-advice.ts:613`, where
`provisionalLabelDay = offsetInfoDays(current, -lagDays)` is published beside a
staged advice request (info-advice.ts:754) so the agent can see which day the
immediate observation is labelled with. The clamp is documented in the source
and never reaches a settlement decision.

`src/farmbench/engine/sensor-irrigation.ts:185` uses
`compareInfoDates(current, expiry) > 0` for "expired", matching the inclusive
predicate instead of re-deriving an exclusive boundary.

The inclusive boundary is pinned by
`tests/unit/entity-readiness/contractors-lawyer.test.ts:397-418`:
`infoNotExpired(record, expiry)` is true and `(expiry + 1 day)` is false.

## What is broken or missing

### Day counts convert to expiry with two conventions (Low, F10)

- Subscriptions: `createActiveSubscription` uses
  `addInfoDays(startedAt, durationDays - 1)` with the comment "Expiry is
  inclusive, so a 365-day term lasts exactly 365 calendar days"
  (info-subscriptions.ts:103-124).
- Imagery: `orderImagery` uses `addInfoDays(orderDate, revisitDays)`
  (imagery.ts:195-198), so a 7-day revisit is valid for 8 calendar days and a
  14-day revisit for 15.
- Sensors: `createInstalledSensor` uses `addInfoDays(installedAt, lifetimeDays)`
  (info-sensors.ts:158), so a 1,460-day lifetime is valid 1,461 days.

All three are read through the same inclusive `infoNotExpired`, so the
difference is real but small: an artifact silently outlives its published band
by one day.

### The boundary is documented but not surfaced (Low, F11)

The tool output says `expires in 0 day(s)` on the expiry day
(`imageryAlerts`, imagery.ts:372-375) while `imageryFresh` still returns true.
The wording reads as "expired" even though the artifact is usable.

## Fix

- Pick one convention for day counts under inclusive expiry (prefer `- 1`, as
  subscriptions do) and apply it in `orderImagery` and `createInstalledSensor`,
  or document per artifact why the band is inclusive-plus-one.
- Word day 0 as `expires today (still usable)` and keep `days < 0` as the only
  stale case.
