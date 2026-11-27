# Findings and fixes — stored-quality aging

All findings are **source-verified**; no runtime probe was run.

## F17-01 (Medium) — Three nightly grade writers, no consolidated receipt
`advanceStoredCropQuality` (`crop-quality.ts:1005`, called `agronomy.ts:1599`) and `market-system.ts` Night pass (`grainGradeAfterAging` `:452-460`; `settlementGradeAfterStorage` `:461-464`; `ageStoredGrainGradesNight` `:101-139`, called `:474`) all write `lot.grade`. Their skip rules are complementary, but no receipt identifies which writer acted. **Fix:** stamp `storageQuality.lastGradeWriter` and publish a nightly grade-change notice.

## F17-02 (Medium) — Aging inputs not observable
`storedYearIndex`/`storedDay` drive `daysInStorage` (`market-system.ts:113-129`), but the sales observation (`observe-views.ts:620-680`) publishes neither the day count nor a projected regrade date or post-dry price. **Fix:** add `daysInStorage`, `nextGradeThresholdDays`, `projectedSettlementCentsPerBu`.

## F17-03 (Low) — Drying does not reverse day-based aging
`grainGradeAfterDrying` (`crop-quality.ts:1841`) only upgrades `high moisture`; aged `US No. 3`/`sample` grades are untouched. **Fix:** document the limitation and add a separate reconditioning model if desired.

## F17-04 (Low) — No standalone dry tool
Drying is inside `store_grain` (`storage.ts:707-724,899-920`) and can be refused with `UNSAFE_STORAGE` (`:690-703`). **Fix:** expose `dryerAvailable` in observation or add a `dry_lot` entry.

## Accepted / not defects
- `advanceStoredCropQuality` is wired nightly (`agronomy.ts:1597-1604`), not dead.
- `grainGradeAfterStorageDays` reaches settlement through `market-system.ts:129` and the persisted lot grade.
- Caller prices are rejected (`markets-tool-sell-spot.ts:187-199`).
