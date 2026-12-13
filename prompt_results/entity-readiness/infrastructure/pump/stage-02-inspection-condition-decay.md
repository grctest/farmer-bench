# Stage 2 — Inspection and condition decay

**Result: Partially functional.** The inspection formula is exactly as specified; the overdue clock is wrong across a year boundary (H-01) and the draw is year-blind (L-01).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Public tool | `inspect_infrastructure_asset`, `operations`, `M/A/E`, requires the run seed | `src/farmbench/tools/registry/infrastructure.ts:231-269` | source-verified |
| Risk formula | `min(0.95, ((100 − conditionPct)/100) × 0.3 + overdueDays × 0.002)` | `src/farmbench/engine/infrastructure-assets.ts:916-919` | source-verified |
| Seeded draw | `uniform(seed, 'machinery', clock.day, 'infrastructure:<assetId>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:920-926` | source-verified |
| Failure write | `failed`/`failedYearIndex`/`failedDay`; `conditionPct − 15` only when newly failed | `src/farmbench/engine/infrastructure-assets.ts:927-945` | source-verified |
| Passed inspection | stamps `lastInspectedYearIndex`/`lastInspectedDay`, clears the due-notice stamp | `src/farmbench/engine/infrastructure-assets.ts:933-936`, `:284-291` | source-verified |
| Night decay | the same −15 is applied by `advanceInfrastructureNight` on a failed night draw | `src/farmbench/engine/infrastructure-assets.ts:3230-3257` | source-verified |
| Overdue clock | `max(0, (yearIndex − origin) × 365 + day − dueDay)`, origin = `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1` | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |
| Persistence | `registeredYearIndex` and `lastInspected*` are persisted asset fields | `src/farmbench/engine/infrastructure-assets.ts:181-212` | source-verified |
| Committed test | never-inspected pump: 10 overdue at day 120, 375 after one year; same-year inspection resets to 10 | `tests/unit/asset-fixes-infrastructure.test.ts` (`F-05`) | committed-artifact |

## Finding H-01 (High) — overdue days add a full year after any prior-year inspection

`infrastructureOverdueDays` never reads `lastInspectedDay`. For a pump (`dueDay 110`) inspected on day 110 of year 0, day 110 of year 1 reports `365` overdue instead of `0`; the Night risk becomes `min(0.9, condition term + 0.73)` and the status tool publishes the inflated number (`tools/registry/infrastructure.ts:403`). The documented purpose is to keep a *never-inspected* asset from resetting at the year boundary (`infrastructure-service.ts:96-102`). Fix: anchor to the inspection date, or add the year term only when no inspection is recorded. Regression: inspect on day 110 of year 0 → 0 overdue on day 110 of year 1; never-inspected keeps F-05 values.

## Finding L-01 (Low) — inspection draw omits the year

The coordinate is `infrastructure:<assetId>` with only `clock.day` (`:920-926`), while the Night draw includes the year (`:3240-3246`). The same calendar day replays the same uniform every year. Fix: include `yearIndex` in the inspection phase coordinate.
