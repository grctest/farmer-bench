# Findings and fixes

Severity-ranked. Counts: Critical 0, High 0, Medium 2, Low 3.

---

## F33-01 [Medium] Bloom calendar uses flat 30-day months against a real 365-day clock

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts#apiaryBloomActive` (`:678-687`); duplicated in `src/farmbench/engine/observe-views.ts:2820-2831`.
- **Why:** Each month/day bound is converted with `(month - 1) * 30 + day`. The simulation clock day is a true day-of-year, so windows drift from the intended calendar as the year progresses (by October the window is ~3 days early). Agents and settlement therefore disagree with the real calendar dates in `APIARY_BLOOM_CALENDAR`.
- **Exact fix:** Add a shared `dayOfYearForMonthDay(month, day)` using cumulative non-leap month lengths (31,28,31,30,31,30,31,31,30,31,30,31) in `calibrated-livestock.ts`, and call it from `apiaryBloomActive` and the observation projection instead of `(month-1)*30+day`.
- **Positive regression scenario:** For Oct 15, `apiaryBloomActive(288)` is true (goldenrod window) and `apiaryBloomActive(285)` reflects the true calendar edge.
- **Negative regression scenario:** A neutral day such as Jan 5 stays false; existing in-window days for April–July remain true.

---

## F33-02 [Medium] Mowing/harvesting a blooming cash crop cannot stamp the nectar blackout

- **Evidence class:** source-verified.
- **File/symbol:** `lastForageCutDay` writers: `src/farmbench/engine/forage.ts:548-549`, `src/farmbench/tools/registry/field-work.ts:1642-1643`; reader `src/farmbench/engine/bees.ts:1178-1186`, `src/farmbench/engine/apiary-quality.ts:860-871`.
- **Why:** The "mowing a bloom crop blackouts nectar" behaviour is only wired to forage/pasture cuts. A normal `harvest_field` or mow of a flowering cash crop (e.g. canola, sunflower) leaves `lastForageCutDay` unset, so the colony keeps the bloom bonus and dearth is never applied, even though the nectar source is gone.
- **Exact fix:** When a harvest/tillage operation removes a standing bloom crop, stamp `lastForageCutYearIndex`/`lastForageCutDay` (or a dedicated `lastNectarRemovalDay`) from the field-work completion handler, and include it in the blackout ordinal computation.
- **Positive regression scenario:** Harvest a flowering canola field; the next apiary tick reports `cutBlackoutUntilDay = cutDay + 45` and `nectarMultiplier = 0.3`.
- **Negative regression scenario:** Harvesting a non-bloom crop or mowing a non-blooming field leaves the bonus unchanged.

---

## F33-03 [Low] `near_bloom` placement bonus keys on crop identity, not live bloom stage

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:177-203`; `src/farmbench/engine/bees.ts#apiaryPlacementFactor` (`:170-178`).
- **Why:** `bloomField` is true whenever the field's crop id is in `BLOOM_CROPS`, regardless of the stand stage. A hive beside a vegetative or already-harvested field still gets the 1.15 placement factor.
- **Exact fix:** Require `field.cropStand?.stage` to be `flowering`/`grain_fill` (reuse `bloomBonusForField({...}).blooming`) before treating the field as a bloom field for placement.
- **Positive regression scenario:** Placing `near_bloom` beside a flowering sunflower field yields placement factor 1.15.
- **Negative regression scenario:** Placing beside a vegetative sunflower field yields the yard factor (1.0) and a note that no nectar bloom is present.

---

## F33-04 [Low] Hives without a field seam bypass calendar and bloom gating

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1165-1191`.
- **Why:** When `seam?.fieldId === undefined`, `bloomMultiplier` stays 1 and `blooming = inNectarSeason`, so an unplaced hive gets full nectar in season with neither the `WILDFLOWER_GAP_FACTOR` (0.55) penalty outside the bloom calendar nor any field bloom bonus. This makes unplaced hives behave differently from placed ones for the same calendar.
- **Exact fix:** Apply `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` to the no-seam case as well (treat the wildflower calendar as the default field).
- **Positive regression scenario:** An unplaced hive in a bloom window has multiplier 1.0; outside a window 0.55.
- **Negative regression scenario:** A hive on a flowering bloom-crop field keeps its 1.25 field bonus.

---

## F33-05 [Low] `BLOOM_CROPS` omits flower crops and soybean

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` (`:824-831`).
- **Why:** The list is `canola, sunflower, pumpkin, potato, alfalfa, cover_mix`. The catalog also has bee-attractive crops `cut_flowers`, `sunflower_flowers` (flowering ornamentals) and `soybean`, which never receive the 1.25 bloom bonus or count as bloom fields for placement.
- **Exact fix:** Add `cut_flowers`, `sunflower_flowers` and `soybean` to `BLOOM_CROPS` (or derive the list from a catalog `nectar_value` field), keeping the stage gate in `bloomBonusForField`.
- **Positive regression scenario:** A flowering `sunflower_flowers` field returns `blooming: true`, multiplier 1.25.
- **Negative regression scenario:** A vegetative soybean field still returns the between-blooms result.
