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
| Night decay | the same −15 is applied by `advanceInfrastructureNight` | `src/farmbench/engine/infrastructure-assets.ts:3230-3257` | source-verified |
| Overdue clock | `max(0, (yearIndex − origin) × 365 + day − dueDay)`, origin = `lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1` | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |
| Service consequence | `generatorInfrastructureFactor` is 0 at failed or condition ≤20, so a worn/failed generator stops backup power | `src/farmbench/engine/power-system.ts:112-135` | source-verified |
| Persistence | inspection and registration stamps persist on the asset | `src/farmbench/engine/infrastructure-assets.ts:181-212` | source-verified |
| Committed test | never-inspected asset accumulates 365 overdue days per year | `tests/unit/asset-fixes-infrastructure.test.ts` (`F-05`) | committed-artifact |

## Finding H-01 (High) — overdue days add a full year after any prior-year inspection

`infrastructureOverdueDays` never reads `lastInspectedDay`. For a generator (`dueDay 100`) inspected on day 100 of year 0, day 100 of year 1 reports 365 overdue; risk saturates near its cap and the status tool publishes the inflated number. Fix: anchor the origin to the inspection date, or add the year term only when no inspection is recorded. Regression: 0 overdue at the same due day next year after an inspection; never-inspected keeps F-05.

## Finding L-01 (Low) — inspection draw omits the year

The coordinate `infrastructure:<assetId>` carries only `clock.day` (`:920-926`) while the Night draw includes the year (`:3240-3246`), so the same calendar day replays one uniform every year. Fix: include `yearIndex`.
