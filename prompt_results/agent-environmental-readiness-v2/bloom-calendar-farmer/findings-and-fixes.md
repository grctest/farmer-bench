# Findings and fixes

Severity-ranked. Counts: Critical 0, High 0, Medium 2, Low 4.

---

## F33-01 [Medium] Bloom calendar uses flat 30-day months against a real 365-day clock

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts#apiaryBloomActive` (`:678-687`); duplicated in `src/farmbench/engine/observe-views.ts:2820-2831`.
- **Why:** Each month/day bound is converted with `(month - 1) * 30 + day`. The simulation clock day is a true day-of-year, so windows drift from the intended calendar as the year progresses (by October the window is ~3 days early). Agents and settlement therefore disagree with the real calendar dates in `APIARY_BLOOM_CALENDAR`.
- **Exact fix:** Add a shared `dayOfYearForMonthDay(month, day)` using cumulative non-leap month lengths (31,28,31,30,31,30,31,31,30,31,30,31) in `calibrated-livestock.ts`, and call it from `apiaryBloomActive` and the observation projection instead of `(month-1)*30+day`.
- **Positive regression scenario:** For Oct 15, `apiaryBloomActive(288)` is true (goldenrod window) and `apiaryBloomActive(285)` reflects the true calendar edge.
- **Negative regression scenario:** A neutral day such as Jan 5 stays false; existing in-window days for April–July remain true.
- **Re-verified:** `bees.ts:678-687` and `observe-views.ts:2820-2829` both still use `(month - 1) * 30 + day` (source-verified).
- **Fix assessment:** **Needs improvement.** A calendar authority already exists: `runDayFromCalendarDate(month, day)` in `src/farmbench/core/calendar.ts:131-139` (with `monthDayToOrdinal` at `:105-114`) converts a real month/day into the one-based March-to-February run day. Reuse it instead of adding a second conversion to `calibrated-livestock.ts`. Also correct the regression example: with the real calendar, Oct 15 is run day 229, not 288 (288 is the flat-30-day value).

---

## F33-02 [Medium] Mowing/harvesting a blooming cash crop cannot stamp the nectar blackout

- **Evidence class:** source-verified.
- **File/symbol:** `lastForageCutDay` writers: `src/farmbench/engine/forage.ts:548-549`, `src/farmbench/tools/registry/field-work.ts:1642-1643`; reader `src/farmbench/engine/bees.ts:1178-1186`, `src/farmbench/engine/apiary-quality.ts:860-871`.
- **Why:** The "mowing a bloom crop blackouts nectar" behaviour is only wired to forage/pasture cuts. A normal `harvest_field` or mow of a flowering cash crop (e.g. canola, sunflower) leaves `lastForageCutDay` unset, so the colony keeps the bloom bonus and dearth is never applied, even though the nectar source is gone.
- **Exact fix:** When a harvest/tillage operation removes a standing bloom crop, stamp `lastForageCutYearIndex`/`lastForageCutDay` (or a dedicated `lastNectarRemovalDay`) from the field-work completion handler, and include it in the blackout ordinal computation.
- **Positive regression scenario:** Harvest a flowering canola field; the next apiary tick reports `cutBlackoutUntilDay = cutDay + 45` and `nectarMultiplier = 0.3`.
- **Negative regression scenario:** Harvesting a non-bloom crop or mowing a non-blooming field leaves the bonus unchanged.
- **Re-verified:** `lastForageCutDay` is written only by pasture forage harvest (`forage.ts:548-549`) and the pasture cut action (`field-work.ts:1642-1643`); readers are `bees.ts:1178-1186` and `apiary-quality.ts:860-871` (source-verified). `registry-work-order-harvest.ts:253` only carries the field value forward.
- **Fix assessment:** **Valid as written.** Prefer a dedicated `lastNectarRemovalDay` over reusing `lastForageCutDay` so a forage cut and a bloom-crop harvest cannot overwrite each other's window; keep the 45-day ordinal math shared with the existing reader.

---

## F33-03 [Low] `near_bloom` placement bonus keys on crop identity, not live bloom stage

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:177-203`; `src/farmbench/engine/bees.ts#apiaryPlacementFactor` (`:170-178`).
- **Why:** `bloomField` is true whenever the field's crop id is in `BLOOM_CROPS`, regardless of the stand stage. A hive beside a vegetative or already-harvested field still gets the 1.15 placement factor.
- **Exact fix:** Require `field.cropStand?.stage` to be `flowering`/`grain_fill` (reuse `bloomBonusForField({...}).blooming`) before treating the field as a bloom field for placement.
- **Positive regression scenario:** Placing `near_bloom` beside a flowering sunflower field yields placement factor 1.15.
- **Negative regression scenario:** Placing beside a vegetative sunflower field yields the yard factor (1.0) and a note that no nectar bloom is present.
- **Re-verified:** `registry-livestock-bees-actions.ts:177-203` still tests only `BLOOM_CROPS.includes(bloomCropId)`; `apiaryPlacementFactor` is a pure site/catalog lookup (`bees.ts:170-178`) (source-verified).
- **Fix assessment:** **Valid as written.** Reuse `bloomBonusForField({...}).blooming` so the placement and nightly paths share one stage gate; keep the `geographyForageFactor` input unchanged so this fix does not move the placement factor twice.

---

## F33-04 [Low] Hives without a field seam bypass calendar and bloom gating

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1165-1191`.
- **Why:** When `seam?.fieldId === undefined`, `bloomMultiplier` stays 1 and `blooming = inNectarSeason`, so an unplaced hive gets full nectar in season with neither the `WILDFLOWER_GAP_FACTOR` (0.55) penalty outside the bloom calendar nor any field bloom bonus. This makes unplaced hives behave differently from placed ones for the same calendar.
- **Exact fix:** Apply `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` to the no-seam case as well (treat the wildflower calendar as the default field).
- **Positive regression scenario:** An unplaced hive in a bloom window has multiplier 1.0; outside a window 0.55.
- **Negative regression scenario:** A hive on a flowering bloom-crop field keeps its 1.25 field bonus.
- **Re-verified:** `bees.ts:1165-1191`: with no seam, `bloomMultiplier` stays 1 and `blooming = inNectarSeason` (source-verified).
- **Fix assessment:** **Valid as written**, but note the collision with F33-01: apply the wildflower gap factor through the same (corrected) calendar conversion, and do not double-apply it for seamed hives, which already multiply by `apiaryBloomActive` (`bees.ts:1187-1189`).

---

## F33-05 [Low] `BLOOM_CROPS` omits flower crops and soybean

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` (`:824-831`).
- **Why:** The list is `canola, sunflower, pumpkin, potato, alfalfa, cover_mix`. The catalog also has bee-attractive crops `cut_flowers`, `sunflower_flowers` (flowering ornamentals) and `soybean`, which never receive the 1.25 bloom bonus or count as bloom fields for placement.
- **Exact fix:** Add `cut_flowers`, `sunflower_flowers` and `soybean` to `BLOOM_CROPS` (or derive the list from a catalog `nectar_value` field), keeping the stage gate in `bloomBonusForField`.
- **Positive regression scenario:** A flowering `sunflower_flowers` field returns `blooming: true`, multiplier 1.25.
- **Negative regression scenario:** A vegetative soybean field still returns the between-blooms result.
- **Re-verified:** `BLOOM_CROPS` is still `canola, sunflower, pumpkin, potato, alfalfa, cover_mix` (`apiary-quality.ts:824-831`) (source-verified).
- **Fix assessment:** **Valid as written.** Adding `soybean` also changes `near_bloom` placement (F33-03) and contract bloom checks, which is intended, but check that each added crop has a real anthesis stage in the stand model so the stage gate does not make the new entries dead.

---

## New findings (enhancement pass)

## NEW-01 [Low] "Between blooms" field returns full nectar although the note and dearth logic say dearth

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/apiary-quality.ts:886-893`; consumer `src/farmbench/engine/bees.ts:1187-1198`.
- **Why:** `bloomBonusForField` returns `nectarMultiplier: 1` with the note `'field between blooms: dearth rations'` when a field has a stand but is not blooming. The nightly loop multiplies that by the calendar gap factor only (1 inside a bloom window), and the dearth detector keys on `bloomMultiplier <= FORAGE_DEARTH_FLOOR` (`bees.ts:1196`), so the documented dearth rations never happen between crop blooms. The note, the `forageDearthTicks` counter and the actual nectar multiplier disagree: only a mown field reaches the floor (0.3); a bare field returns 0.7 and also stays above the dearth threshold.
- **Exact fix:** Decide one authority: either return `FORAGE_DEARTH_FLOOR` for a standing non-bloom field (matching the note and the dearth counter), or change the note and the dearth threshold to describe wildflower support. Whichever is chosen, make the dearth detector read the same value rather than a second comparison.
- **Positive regression:** A hive beside a vegetative canola field in a bloom window reports the same multiplier in the tool readout as the nightly loop applies, and the dearth counter agrees.
- **Negative regression:** A hive beside a flowering field keeps 1.25, and a mown field keeps 0.3.

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | F33-01, F33-02, F33-03, F33-04, F33-05 |
| Corrected | none |
| Invalidated | none |
| New | NEW-01 (Low) |

All six are source-verified; runtime was not re-probed. The verdict stays **Partially functional**:
the calendar, bloom bonus and blackout are live, while the calendar conversion, cash-crop blackout,
placement stage gate and between-blooms dearth remain incomplete.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F33-01 | Medium | OPEN | Flat `(month - 1) * 30 + day` still used (`engine/bees.ts:681-682`, `engine/observe-views.ts:2821-2822`); the real authority `runDayFromCalendarDate` (`core/calendar.ts:131-139`) is not called. |
| F33-02 | Medium | OPEN | `lastForageCutDay` is still written only by pasture forage harvest (`tools/registry/field-work.ts:1665`) and grazing (`engine/forage.ts:548-549`); cash-crop harvest never stamps it. |
| F33-03 | Low | OPEN | The placement bloom test is still crop-id only (`tools/livestock/registry-livestock-bees-actions.ts:181-183`); `apiaryPlacementFactor` is a pure site lookup (`engine/bees.ts:170-178`). |
| F33-04 | Low | OPEN | No-seam hives still keep `bloomMultiplier = 1` and `blooming = inNectarSeason` (`engine/bees.ts:1165-1191`). |
| F33-05 | Low | OPEN | `BLOOM_CROPS` is still `canola, sunflower, pumpkin, potato, alfalfa, cover_mix` (`engine/apiary-quality.ts:824-831`). |
| NEW-01 | Low | OPEN | A standing non-bloom field still returns `nectarMultiplier: 1` with the dearth note (`engine/apiary-quality.ts:886-893`), consumed at `engine/bees.ts:1187-1198`. |
<!-- closure-pass:end -->
