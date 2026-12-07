# Stage 2 — Inspection and condition decay

**Result: Partially functional** (formula correct; overdue clock wrong after a late inspection, F-03).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Public tool | `inspect_infrastructure_asset` (`operations`, action `inspect_infrastructure`, phase `M/A/E`) | `src/farmbench/tools/registry/infrastructure.ts:210` | source-verified |
| Requires seed | `VALIDATION_ERROR` without `context.seed` | `src/farmbench/tools/registry/infrastructure.ts:219-225` | source-verified |
| Risk formula | `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:890-893` | source-verified |
| RNG stream | `uniform(seed, 'machinery', day, 'infrastructure:<id>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:894-901` | source-verified |
| Failed draw | Sets `failed`/`failedYearIndex`/`failedDay`; no condition change | `src/farmbench/engine/infrastructure-assets.ts:902-913` | source-verified |
| Passed inspection | Writes inspection year/day, clears due-notice stamp | `src/farmbench/engine/infrastructure-assets.ts:903-905` | source-verified |
| Night condition loss | `max(0, conditionPct - 15)` on failure roll | `src/farmbench/engine/infrastructure-assets.ts:3123-3130` | source-verified |
| Overdue clock | year-only origin; `lastInspectedDay` unused | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |

## Trace

`inspect_infrastructure_asset` → `inspectInfrastructureAsset` (`infrastructure-assets.ts:876`) draws on the seeded `machinery` stream keyed `infrastructure:<id>`. Failure writes only failure stamps; the 15-point loss is applied by `advanceInfrastructureNight` when its own Night roll fails. There is no time-based decay.

**Gap (F-03):** `infrastructureOverdueDays` ignores `lastInspectedDay`. A late inspection leaves a non-zero overdue count for the rest of the year and over-counts by the inspection day-of-year after the year boundary. Both `get_infrastructure_status` and inspection risk consume it. Night only partly shields because it skips assets inspected this year (`:3109`).
