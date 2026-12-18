# Stored assets, perennials, and work-order carry-over

Docs: `lat.md/crop-operations.md#Hauling and storage`, `#Quality grading`; `lat.md/crops.md#Crop quality and rotation memory`, `#Orchard and perennial husbandry`; `lat.md/scheduler.md#Carry-over and resume`.

Source: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `perennial-blocks.ts`, `scheduler/carry-over.ts`.

## Stored quality - guarded across the boundary

`advanceStoredCropQuality` uses absolute ordinals: `currentOrdinal = clock.yearIndex * 365 + clock.day` compared against each lot's persisted `storedYearIndex * 365 + storedDay` (`crop-quality.ts:1269-1285`), and the same ordinal pair drives flower vase-life decay and elapsed-day math (`crop-quality.ts:1288-1295, 1361-1374, 2464-2468`). A lot stored on day 300 of year 1 therefore ages 66 days by day 1 of year 2 instead of restarting. Cumulative loss is capped at 0.95 and zero-quantity lots are dropped (`lat.md/crops.md#Crop quality and rotation memory`).

Runtime note: no opening inventory lot carries a `storageQuality` record (`opening lots with storageQuality: []`), so the aging path was source-verified rather than re-probed. No lot was minted just to exercise it.

## Work-order carry-over - guarded and bounded

`src/farmbench/engine/scheduler/carry-over.ts`:

- `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_AUTO_CANCEL_DAYS = 21`, `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:87, 90, 108, 117`).
- `isPastAutoCancelThreshold(daysPaused)` is `daysPaused >= 21` (`carry-over.ts:99-101`) and is the single comparator shared by the Night stale-cancel path and `autoResumeDecision`.
- `pausedDays(order, currentDay, currentYearIndex)` converts both ends to absolute days when a year index is present, and falls back to the same-crop-year subtraction only for legacy orders with no year stamp (`carry-over.ts:366-380`). `overdueDays` does the same (`carry-over.ts:529-541`).
- `autoResumeDecision` (`carry-over.ts:638+`) orders decisions: past-cap cancel, weather/trafficability hold with an enabling tool, closed window cancel, operator pause hold, unmet gates hold, then resume. A manual `resume_work_order` rebinds the operator and re-validates availability/qualification against fresh state (`lat.md/scheduler.md#Carry-over and resume`).
- `ResumeConditions` is a closed set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, boolean `lightning_clear`); unknown keys are rejected and known numeric keys are bounded to agronomic ranges.

## Perennials - bearing advances, horizon reporting is pinned to one year

`perennialBlockFactor` applies juvenile-age, pruning, crop-load and biennial effects to quality (`perennial-blocks.ts:1456`), and `recordBlockYield` keeps bounded annual yield history (`perennial-blocks.ts:648`) validated by the invariant hub (at most four annual observations per block, `lat.md/invariants.md#Advanced systems`).

The horizon view is not multi-year aware:

- `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 (`perennial-blocks.ts:110`).
- `perennialBlockView` computes `yearsToBearing` from the block's age and then `horizonYears = PERENNIAL_RUN_HORIZON_YEARS`, `bearsWithinHorizon = yearsToBearing <= horizonYears` (`perennial-blocks.ts:1555-1558`).

In a 2-3 year attempt a block that bears in year 2 is still reported `bearsWithinHorizon: false` (and the payback alert stays based on a one-year horizon), which can steer an agent away from a profitable multi-year block. The view is advisory - it changes no settlement - but it is exactly the kind of multi-year decision the prompt asks about.

## Verdict

- stored quality: **guarded** (source-verified)
- carry-over aging and auto-cancel: **guarded** (source-verified; absolute-day arithmetic)
- perennial bearing: **advances correctly**
- perennial horizon reporting: **wrong for multi-year runs** (see findings)
