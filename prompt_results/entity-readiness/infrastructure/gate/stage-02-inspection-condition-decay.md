# Stage 2 — Inspection and condition decay

**Result: Partially functional.** The inspection formula is exactly as specified; the overdue clock that feeds it is wrong across a year boundary (H-01), and the inspection draw is year-blind (L-01).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Public tool | `inspect_infrastructure_asset`, `operations`, phase `M/A/E`, requires the run seed | `src/farmbench/tools/registry/infrastructure.ts:231-269` | source-verified |
| Risk formula | `min(0.95, ((100 − conditionPct)/100) × 0.3 + overdueDays × 0.002)` | `src/farmbench/engine/infrastructure-assets.ts:916-919` | source-verified |
| Seeded draw | `uniform(seed, 'machinery', clock.day, 'infrastructure:<assetId>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:920-926` | source-verified |
| Failure write | sets `failed`, `failedYearIndex`, `failedDay`; applies `conditionPct − 15` **only** when newly failed | `src/farmbench/engine/infrastructure-assets.ts:927-945` | source-verified |
| Passed inspection | stamps `lastInspectedYearIndex`/`lastInspectedDay` and clears the due-notice stamp | `src/farmbench/engine/infrastructure-assets.ts:933-936`, `:284-291` | source-verified |
| Night decay | `advanceInfrastructureNight` applies the same −15 on a failed night draw | `src/farmbench/engine/infrastructure-assets.ts:3230-3257` | source-verified |
| Overdue clock | `max(0, (yearIndex − origin) × 365 + day − dueDay)`, origin = `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1` | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |
| Year-boundary persistence | `registeredYearIndex` and `lastInspected*` persist on `InfrastructureAssetState` | `src/farmbench/engine/infrastructure-assets.ts:181-212` | source-verified |
| Committed test | never-inspected asset: overdue 10 at day 120, 375 after one year | `tests/unit/asset-fixes-infrastructure.test.ts` (`F-05`) | committed-artifact |

## Trace

The agent calls `inspect_infrastructure_asset { assetId }`; the handler forwards the session seed to `inspectInfrastructureAsset`, which computes the overdue days, rolls one `machinery`-stream uniform and, on a failed draw, stamps the failure and removes 15 condition points. A passed draw only stamps the inspection date, so the asset keeps its condition and is exempt from the Night failure roll for the rest of that year (`advanceInfrastructureNight` skips `lastInspectedYearIndex === clock.yearIndex`, `infrastructure-assets.ts:3233`).

## Finding H-01 (High) — overdue days add a full year after any prior-year inspection

`infrastructureOverdueDays` ignores `lastInspectedDay`. For a gate (`dueDay 140`) inspected on day 140 of year 0:

- year 0, day 140: `(0)×365 + 140 − 140 = 0` overdue (correct);
- year 1, day 1: `(1)×365 + 1 − 140 = 226` overdue — **before** the next due date;
- year 1, day 140: `365` overdue, so Night risk is `min(0.9, condition term + 0.73)` and inspection risk `min(0.95, condition term + 0.73)`.

The documented purpose (`infrastructure-service.ts:96-102`) is that a *never-inspected* asset must not reset at the year boundary; the same arithmetic is wrongly applied to an inspected asset. Every annual cycle after the first inspection is reported (status, asset watch, notices) and rolled as if it were a year late. Fix: measure overdue from the last inspection date (e.g. include `lastInspectedDay` in the origin, or only accumulate the year term when `lastInspectedYearIndex` is absent), and add a regression asserting that a gate inspected at day 140 of year 0 has 0 overdue at day 140 of year 1.

## Finding L-01 (Low) — inspection draw omits the year

The inspection phase coordinate is `infrastructure:<assetId>` with only `clock.day`; the Night roll includes `${yearIndex}` (`infrastructure-assets.ts:3244`). The same calendar day therefore replays the identical uniform in every year. Fix: include `yearIndex` in the inspection phase string (hash-changing only for the inspection path).
