# Stage 6 — Dating

Question: does information-date arithmetic make result staleness explicit to the agent?

## Documented contract

`lat.md/information-programs.md#Information dating`: `infoDate`, `addInfoDays`, `compareInfoDates`, `infoNotExpired` share a fixed 365-day algebra; `infoNotExpired` is inclusive. Soil-test nitrate credits are a separate timing seam: `soilTestResultAvailable` gates on seeded business-day turnaround and `soilTestAgeDays` decays freshness by calendar days, both on the 365-day basis but outside `infoNotExpired`.

## Live caller chain

- `src/farmbench/engine/info-state.ts#infoDate` (lines 309–317) rejects year < 0 and day outside 1..365; `#addInfoDays` (320–328) converts `yearIndex*365 + day - 1 + days` and wraps; `#compareInfoDates` (332–334) orders on `yearIndex*365 + day`; `#infoNotExpired` (337–345) is inclusive; `#offsetInfoDays` (348–357) clamps at absolute day zero.
- `src/farmbench/engine/soil-test.ts#toAbsoluteRunDay` (lines 1198–1201) uses `yearIndex*365 + day` (the same ordinal as `compareInfoDates`, one more than the `addInfoDays` internal ordinal, which is harmless because every soil-test comparison uses the same function). `#soilTestAgeDays` (465–473) is the difference between the current absolute day and `sampledAt`; `#soilTestResultAvailable` (441–449) is the `>=` gate.
- `soilTestNitrateCredit` publishes `ageDays`, `halfLifeDays`, `freshnessFactor`, `measuredKgHa`, `creditedKgHa` (soil-test.ts lines 519–525). Both live readouts add `activeGrowingConditions`: `observe.ts#get_corn_mrtn_n_rate_band` line 860 and `observe.ts#get_soil_report` lines 1058–1059.
- `get_soil_report` also publishes `sampledAt`, `availableAt`, `ageDays` (lines 988–990) and `validityWindowDays` with status `'provisional guidance; age is reported without expiry enforcement'` (lines 1025–1030). `settledAt` is stamped on the record at settlement (`soil-test.ts` lines 535–538, 567–570) but **no tool publishes the `nitrateCreditSettlement` stamp** — see F10.

## What works (source-verified)

- Staleness is explicit: the agent sees `ageDays`, the 30-day `halfLifeDays`, the resulting `freshnessFactor`, and now `activeGrowingConditions`, so it can tell whether decay was applied (`freshnessFactor < 1` under active growth) or suppressed (`freshnessFactor === 1` because no crop is standing).
- All soil-test dates use one absolute-day ordinal and are validated by `assertSoilTestDate` (soil-test.ts lines 1185–1195), so a corrupt year/day cannot slip through.

## What is broken or missing

- No expiry is enforced on staleness; `get_soil_report` publishes a 2–4 year validity window but explicitly states "age is reported without expiry enforcement". This matches the documented contract ("staleness is explicit"), so it is a disclosed limitation, not a defect.
- Minor ambiguity: `freshnessFactor === 1` also occurs at `ageDays === 0`, but `ageDays` is published alongside it and `activeGrowingConditions` is now published too, so the agent can disambiguate. **Resolved since prior audit** (the earlier report asked for a `decayApplied`/basis flag; the current readouts provide `activeGrowingConditions` at `observe.ts` lines 860 and 1058–1059).

No runtime probe was run; conclusions are source-verified.
