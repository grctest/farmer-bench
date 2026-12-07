# Findings and fixes — `winter_wheat`

## Resolved since prior audit

No prior audit artifacts were available; nothing is claimed resolved. Runtime not re-probed.

---

## W-01 — Harvest window is anchored to one absolute year, so a missed window is permanent (High)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370` (`createHarvestWorkOrder`), with
  `cropCalendarWindow` (`catalog/crops.ts:268-281`) and `winter_wheat.json` harvest
  `year_offset: 1`.
- **Why it matters:** the check computes `absoluteDay = yearIndex*365 + day`, `startOrdinal =
  365 + window.startDay`, `endOrdinal = window.endDay` (already +365). For winter wheat the window is
  absolute 492–507 (yearIndex 1, run days 127–142). In year 2 `absoluteDay ≥ 730 > 507`, so
  `OUTSIDE_HARVEST_WINDOW` is returned forever. A stand that matures after Jul 20 of year 1 can
  never be harvested, yet still occupies the field.
- **Exact fix:** anchor the window to the stand's `plantingYear` (e.g. compare
  `absoluteDay` against `plantingYear*365 + window.startDay` and `+yearOffset*365 + window.endDay`),
  or allow the window in every year after maturity with a delay penalty.
- **Positive regression:** plant in year 0, force maturity after Jul 20 year 1 → harvest still
  bookable in year 2 (or a clear, priced abandonment).
- **Negative regression:** harvest inside year-1 window behaves as today.

## W-02 — Unharvested-wheat carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `unharvestedCarryoverFitnessFactor` (`:750-782`).
- **Why it matters:** the marker path cannot see winter wheat, and no planting row is written, so an abandoned wheat season produces no next-year penalty.
- **Exact fix:** write a yield-less history row at planting and include winter wheat (or make the marker generic).
- **Positive regression:** abandon wheat, cross the boundary, replant → fitness ≤ 0.94.
- **Negative regression:** harvested wheat → no unharvested haircut.

## W-03 — Cross-year harvest history is keyed to the harvest year (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts:150-170` (uses `completedClock.yearIndex`),
  `field-history.ts:23-53`.
- **Why it matters:** winter wheat is planted in year N and harvested in N+1. Because no planting row exists, the only row is the N+1 harvest row. Rotation `yearsSince` then measures from the harvest year, and consecutive-season counting can mis-attribute the crop.
- **Exact fix:** key the history row to the stand's `plantingYear` (or write planting rows and update them).
- **Positive regression:** wheat harvested year 1 then planted again year 2 → `yearsSince` reflects the planting interval, not 1.
- **Negative regression:** same-year crops unchanged.

## W-04 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** only late tiers are charged; `PLANTING_SLOPES.winter_wheat.lossPerDayEarly`
  (`timing-curves.ts:59-66`) is never applied for the calibrated path.
- **Exact fix:** add an early tier and apply it symmetrically.
- **Positive regression:** plant Aug 25 (before Sep 1 optimum) → factor < 1.
- **Negative regression:** plant Sep 1–20 → factor 1.

## W-05 — Final planting day (Oct 17) is later than the catalog window end (Oct 5) (Low)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:956-971` (`NON_RMA_FINAL_PLANTING_DAYS.winter_wheat = 290`),
  `winter_wheat.json` planting window end Oct 5.
- **Why it matters:** an Oct 6–17 planting is outside the catalog window (warning) but still insured, which is a confusing double signal.
- **Exact fix:** align the final planting date with the catalog window, or document why they differ.
- **Positive regression:** Oct 10 planting reports both the window warning and covered status with an explanation.
- **Negative regression:** Sep 10 planting unchanged.

## W-06 — Prompt's harvest-day magnitude is stale (Low)

- **Evidence class:** source-verified arithmetic.
- **Symbols:** `winter_wheat.json` harvest Jul 5–20, `year_offset: 1`; `core/calendar.ts:31-34`.
- **Why it matters:** the prompt says harvest near run days 551–566. With a March-based crop year, Jul 5 = run day 127 and Jul 20 = 142; plus 365 gives absolute 492–507. The stated 551–566 does not match current source.
- **Exact fix:** correct the prompt/committed artifact to 492–507 (or state the basis if a different one was intended).
- **Positive regression:** a doc check asserts 492–507.
- **Negative regression:** other crops' window arithmetic unchanged.

## W-07 — Chill fallback ignores the year (Low)

- **Evidence class:** source-verified.
- **Symbols:** `agronomy.ts#chillingHoursSincePlanting` (`:1096-1117`).
- **Why it matters:** the fallback computes `elapsedDays` modulo 365, so after a year it wraps and under-counts. New stands persist `vernalizationHours` (`phenology.ts:404-406`) so the fallback is not used for them, but a stand created without the counter would be mis-scored.
- **Exact fix:** pass the year index (or require the persisted counter) instead of a modulo day difference.
- **Positive regression:** a legacy stand without a counter retains chill across the boundary.
- **Negative regression:** same-year chill is unchanged.
