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
- **Re-verified:** `registry-work-order-harvest.ts:326-370`, `catalog/crops.ts:268-281` (the end day includes `yearOffset * 365`) and `winter_wheat.json:45-58` (`year_offset: 1`) (source-verified).
- **Correction (scope):** this gate lives only on the whole-field path. Zoned harvest returns from `createZonedHarvestWorkOrder` first (`registry-work-order-harvest.ts:260-265`) and that path never checks the window nor publishes the catalog-window warning; because every opening field carries zones (`scenario.ts:724-745`), the default scenario bypasses the gate entirely, while a zone-less field is permanently locked after year 1. Severity stays High: the two paths disagree about whether a year-offset harvest is bounded.

## W-02 — Unharvested-wheat carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `unharvestedCarryoverFitnessFactor` (`:750-782`).
- **Why it matters:** the marker path cannot see winter wheat, and no planting row is written, so an abandoned wheat season produces no next-year penalty.
- **Exact fix:** write a yield-less history row at planting and include winter wheat (or make the marker generic).
- **Positive regression:** abandon wheat, cross the boundary, replant → fitness ≤ 0.94.
- **Negative regression:** harvested wheat → no unharvested haircut.
- **Re-verified:** `field-history.ts:694-698` (markers are pumpkin/dry_bean only), `:669-685` (`withPlantingHistoryQuality` has no caller), `:750-782` (`unharvestedCarryoverFitnessFactor`, live via `crop-completion.ts:821-825`) (source-verified).
- **Scope correction:** every field-level history writer records a harvest row with a yield (`crop-completion-harvest.ts:158-169`, `crop-completion.ts:1562-1571`, `crop-operations.ts:1438-1443`), so no row without `yieldPerAcre` exists and the marker path cannot fire for any crop, not only winter wheat.

## W-03 — Cross-year harvest history is keyed to the harvest year (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts:150-170` (uses `completedClock.yearIndex`),
  `field-history.ts:23-53`.
- **Why it matters:** winter wheat is planted in year N and harvested in N+1. Because no planting row exists, the only row is the N+1 harvest row. Rotation `yearsSince` then measures from the harvest year, and consecutive-season counting can mis-attribute the crop.
- **Exact fix:** key the history row to the stand's `plantingYear` (or write planting rows and update them).
- **Positive regression:** wheat harvested year 1 then planted again year 2 → `yearsSince` reflects the planting interval, not 1.
- **Negative regression:** same-year crops unchanged.
- **Re-verified:** `crop-completion-harvest.ts:150-169` and the call at `:223-238` key the row on `completedClock.yearIndex`; `field-history.ts:23-53` is unchanged (source-verified).

## W-04 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** only late tiers are charged; `PLANTING_SLOPES.winter_wheat.lossPerDayEarly`
  (`timing-curves.ts:59-66`) is never applied for the calibrated path.
- **Exact fix:** add an early tier and apply it symmetrically.
- **Positive regression:** plant Aug 25 (before Sep 1 optimum) → factor < 1.
- **Negative regression:** plant Sep 1–20 → factor 1.
- **Re-verified:** `timing-curves.ts:433-450` applies only late tiers; `PLANTING_SLOPES.winter_wheat.lossPerDayEarly = 0.002` (`:59-66`) is unread on the calibrated path; `crop-completion.ts:826-831` uses it (source-verified).

## W-05 — Final planting day (Oct 17) is later than the catalog window end (Oct 5) (Low)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:956-971` (`NON_RMA_FINAL_PLANTING_DAYS.winter_wheat = 290`),
  `winter_wheat.json` planting window end Oct 5.
- **Why it matters:** an Oct 6–17 planting is outside the catalog window (warning) but still insured, which is a confusing double signal.
- **Exact fix:** align the final planting date with the catalog window, or document why they differ.
- **Positive regression:** Oct 10 planting reports both the window warning and covered status with an explanation.
- **Negative regression:** Sep 10 planting unchanged.
- **Re-verified:** `timing-curves.ts:956-971` still has `winter_wheat: 290` (Jan-based, Oct 17) against `winter_wheat.json:11-21` (planting window ends Oct 5) (source-verified).

## W-06 — Prompt's harvest-day magnitude is stale (Low)

- **Evidence class:** source-verified arithmetic.
- **Symbols:** `winter_wheat.json` harvest Jul 5–20, `year_offset: 1`; `core/calendar.ts:31-34`.
- **Why it matters:** the prompt says harvest near run days 551–566. With a March-based crop year, Jul 5 = run day 127 and Jul 20 = 142; plus 365 gives absolute 492–507. The stated 551–566 does not match current source.
- **Exact fix:** correct the prompt/committed artifact to 492–507 (or state the basis if a different one was intended).
- **Positive regression:** a doc check asserts 492–507.
- **Negative regression:** other crops' window arithmetic unchanged.
- **Re-verified:** `core/calendar.ts` `CROP_YEAR_MONTHS` starts at March (`:31-34`), Jul 5 = run day 127 and Jul 20 = 142, plus 365 = 492–507 at `yearIndex 1`; the prompt line ("harvest near run days 551–566") is Jan-based DOY + 365 (source-verified arithmetic).

## W-07 — Chill fallback ignores the year (Low)

- **Evidence class:** source-verified.
- **Symbols:** `agronomy.ts#chillingHoursSincePlanting` (`:1096-1117`).
- **Why it matters:** the fallback computes `elapsedDays` modulo 365, so after a year it wraps and under-counts. New stands persist `vernalizationHours` (`phenology.ts:404-406`) so the fallback is not used for them, but a stand created without the counter would be mis-scored.
- **Exact fix:** pass the year index (or require the persisted counter) instead of a modulo day difference.
- **Positive regression:** a legacy stand without a counter retains chill across the boundary.
- **Negative regression:** same-year chill is unchanged.
- **Re-verified:** `agronomy.ts:1096-1117` still reduces elapsed days modulo 365 (`:1114`); `agronomy.ts:1165-1166` uses `stand.vernalizationHours ?? chillingHoursSincePlanting(...)` and new stands seed the counter (`phenology.ts:404-406`) (source-verified).

---

## New findings (enhancement pass)

### NEW-01 (Critical) - Default zoned harvest bypasses winter-wheat settlement

- **Evidence class:** source-verified.
- **Symbols / locations:** `registry-work-order-harvest.ts:260-265`; `scheduler/index.ts:1055-1091`; `crop-zone-commit.ts:488-500`; `crop-zones.ts:1071-1142`; `crop-completion-harvest.ts:1516-1557` (straw lot and full settlement); `scenario.ts:724-745` + `run-config.ts:89-93`.
- **Why it matters:** the default zoned harvest never reaches `applyHarvestCompletion`, so winter wheat loses its straw byproduct lot, Fusarium/DON and sprout grade, drydown moisture and wet loss, calibrated shatter, nutrient export and the frost-quality risk. The zoned lot is minted from reference price with a synthetic 54-60 lb/bu test weight. It also skips the year-offset harvest gate and horizon disclosure (W-01).
- **Fix:** one shared zoned/whole-field harvest settlement helper, with the straw byproduct and DON truth preserved per zone.
- **Positive regression:** zoned vs whole-field harvest of the same wheat stand → same grain grade/moisture, same straw kg, same nutrient export.
- **Negative regression:** a zoned flower harvest keeps its flower-only overlay; a clean dry wheat lot is not docked.
- **Canonical issue:** shared with `SBA-01`, `WW-C02`, `CAN-01`, `SUF-01`; fix once in the shared helper.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| W-01 | Corrected (scope: whole-field path only; zoned default skips the gate) |
| W-02 | Confirmed (marker path unreachable for all crops) |
| W-03 | Confirmed |
| W-04 | Confirmed |
| W-05 | Confirmed |
| W-06 | Confirmed |
| W-07 | Confirmed |
| NEW-01 | New (Critical): zoned harvest bypasses winter-wheat settlement |

Counts: 6 confirmed / 1 corrected / 0 invalidated / 1 new. No runtime probe: seed 42, standard ruleset, "standard diversified farm", 730-day horizon for harvest claims, not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
