# Stored assets, perennials, and work-order carry-over

Docs: `lat.md/crop-operations.md#Hauling and storage`, `#Quality grading`; `lat.md/crops.md#Orchard and perennial husbandry`; `lat.md/scheduler.md#Carry-over and resume`.
Source: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `perennial-blocks.ts`, `scheduler/carry-over.ts`.

## Stored quality - guarded across years

`advanceStoredCropQuality` (crop-quality.ts:1264+) computes `currentOrdinal = clock.yearIndex * 365 + clock.day` and compares against each lot's stored ordinal (`storedYearIndex * 365 + storedDay`, line 1284). Aging, flower vase-life decay and grain regrade therefore continue across the year boundary rather than restarting. Cumulative loss is capped (0.95) and zero-quantity lots are dropped (documented `lat.md/crops.md#Crop quality and rotation memory`).

## Work-order carry-over - guarded, bounded by absolute day counts

`src/farmbench/engine/scheduler/carry-over.ts` publishes the bounds read by both the Night stale-cancel path and the resume path:

- `MACHINE_HOLD_DAYS = 5` (line 87)
- `AUTO_CANCEL_PAUSED_DAYS = 21` (line 90)
- `OVERDUE_AUTO_CANCEL_DAYS = 21` (line 108)
- `OVERDUE_BUMP_CAP = 7` (line 117)

`autoResumeDecision` (line 640) computes `daysPaused(order, currentDay, currentYearIndex)` using the persisted year index, so a pause spanning day 365 is aged by the full absolute interval. A manual `resume_work_order` re-runs the availability/qualification gate (ill/exhausted/unqualified hand -> `OPERATOR_EXHAUSTED`, order stays paused), and resume conditions are re-validated against fresh state. Unknown resume-condition keys are rejected; the set is closed (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, plus boolean `lightning_clear`).

## Perennials - bearing advances, horizon is pinned to one year

`perennialBlockFactor` (perennial-blocks.ts:1456) applies juvenile-age, pruning, crop-load and biennial effects, and `recordBlockYield` (line 648) keeps bounded annual history. `PERENNIAL_RUN_HORIZON_YEARS` (line 110) is `Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 regardless of the attempt length, so `perennialBlockView` reports `bearsWithinHorizon` against one year even when the run is 2-3 years long.

## Verdict

- stored quality: **guarded**
- carry-over aging: **guarded**
- perennial bearing: **advances**, but horizon reporting is **wrong for multi-year runs** (see findings)
