# Findings and fixes (enhanced) - bloom-calendar farmer

Canonical cleaned list. Evidence class for every entry: **source-verified**. Runtime not re-probed.

## F33-01 [Medium] - Bloom calendar uses flat 30-day months against a real 365-day clock

- **File/symbol:** `src/farmbench/engine/bees.ts#apiaryBloomActive` (`:678-687`); duplicated in `src/farmbench/engine/observe-views.ts:2820-2831`; source windows `src/farmbench/engine/calibrated-livestock.ts:343-372`.
- **Why it matters:** each bound is `(month - 1) * 30 + day` while the clock day is a true day-of-year, so windows drift (e.g. goldenrod Aug 25-Oct 15 maps to 235-285 instead of 237-288). Agents and settlement disagree with the dates in `APIARY_BLOOM_CALENDAR`.
- **Improved fix:** add a shared `dayOfYearForMonthDay(month, day)` using cumulative non-leap month lengths (31,28,31,30,31,30,31,31,30,31,30,31) in `calibrated-livestock.ts` and call it from both `apiaryBloomActive` and the observation projection.
- **Positive regression:** `dayOfYearForMonthDay(10,15) === 288`; `apiaryBloomActive(288)` is true and `apiaryBloomActive(289)` false; `apiaryBloomActive(236)` is false (the flat code wrongly returns true from 235).
- **Negative regression:** Jan 5 stays false and the dandelion window (Apr 15-May 20 = 105-140) is unchanged.

## F33-02 [Medium] - Mowing/harvesting a blooming cash crop cannot stamp the nectar blackout

- **File/symbol:** writers `src/farmbench/engine/forage.ts:548-549`, `src/farmbench/tools/registry/field-work.ts:1642-1643`; readers `src/farmbench/engine/bees.ts:1178-1186`, `src/farmbench/engine/apiary-quality.ts:860-871`, `src/farmbench/engine/observe-views.ts:503-535`.
- **Why it matters:** the blackout is wired only to forage/pasture cuts. A `harvest_field` or mow of a flowering cash crop leaves `lastForageCutDay` unset, so the colony keeps the bloom bonus and dearth never applies even though the nectar source is gone.
- **Improved fix:** add a dedicated `lastNectarRemovalDay`/`lastNectarRemovalYearIndex` to field state and stamp it from the harvest/tillage completion when the stand was flowering; include it in the blackout ordinal computation (engine loop, observation projection and the `fieldNectarWindow` readout). Do **not** reuse `lastForageCutDay`: it is the once-per-year pasture-cut guard (`field-work.ts:1588`, `forage.ts:452`) and the normal-harvest block (`tools/registry-work-order-harvest.ts:247-259`).
- **Positive regression:** harvesting a flowering canola field makes the next apiary tick report `cutBlackoutUntilDay = day + 45` and `nectarMultiplier = 0.3`.
- **Negative regression:** harvesting a non-bloom crop or mowing a non-blooming field leaves the bonus unchanged, and a same-year pasture cut is still allowed after a grain harvest.

## F33-03 [Low] - `near_bloom` placement bonus keys on crop identity, not live bloom stage

- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:177-187`; `src/farmbench/engine/bees.ts#apiaryPlacementFactor` (`:170-178`).
- **Why it matters:** `bloomField` is true whenever the field's crop id is in `BLOOM_CROPS`, regardless of stand stage, so a hive beside a vegetative or already-harvested field still gets the 1.15 placement factor.
- **Improved fix:** set `bloomField` from `bloomBonusForField({ cropId, hasStand, stage }).blooming` (already stage-gated at `apiary-quality.ts:872-885`).
- **Positive regression:** placing `near_bloom` beside a flowering sunflower field yields placement factor 1.15.
- **Negative regression:** placing beside a vegetative sunflower field yields the yard factor (1.0) and a note that no nectar bloom is present.

## F33-04 [Low] - Hives without a field seam bypass calendar and bloom gating

- **File/symbol:** `src/farmbench/engine/bees.ts:1165-1191`.
- **Why it matters:** when `seam?.fieldId === undefined`, `bloomMultiplier` stays 1 and `blooming = inNectarSeason`, so an unplaced hive gets full nectar in season with neither the `WILDFLOWER_GAP_FACTOR` (0.55) penalty outside the bloom calendar nor any field bloom bonus. It also feeds `forageIndex` `blooming: true` all season.
- **Improved fix:** for the no-seam case apply `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` **and** set `blooming` from the calendar, so the forage index and the nectar multiplier agree.
- **Positive regression:** an unplaced hive in a bloom window has multiplier 1.0 and `blooming: true`; outside a window it has 0.55 and `blooming: false`.
- **Negative regression:** a hive seamed to a flowering bloom-crop field keeps its 1.25 field bonus.

## F33-05 [Low] - `BLOOM_CROPS` omits flower crops and soybean

- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` (`:824-831`).
- **Why it matters:** the list is `canola, sunflower, pumpkin, potato, alfalfa, cover_mix`. The catalog also carries bee-attractive `cut_flowers`, `sunflower_flowers` and `soybean`, which never receive the 1.25 bloom bonus or count as bloom fields for placement.
- **Improved fix:** derive the list from a catalog `nectar_value` field (preferred), or add the three crops and keep the stage gate in `bloomBonusForField`. Adding a crop also changes placement `bloomField` (F33-03), so verify each crop's nectar value rather than assuming 1.25.
- **Positive regression:** a flowering `sunflower_flowers` field returns `blooming: true`, multiplier 1.25.
- **Negative regression:** a vegetative soybean field still returns the between-blooms result.

## NEW-BC-01 [Low] - Bloom-calendar projection omits the forage identity

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-views.ts:2820-2831`; source data `src/farmbench/engine/calibrated-livestock.ts:343-372`.
- **Why it matters:** the agent sees windows as `{startDay, endDay, active}` but not which forage each window represents (`dandelion`, `white_alsike_clover`, `sweetclover_alfalfa`, `goldenrod_aster`), so it cannot map a window to the crops/flowers driving it.
- **Improved fix:** include `forage` (and a stable window id) in the projection.
- **Positive regression:** the Aug-Oct window reads `forage: 'goldenrod_aster'`.
- **Negative regression:** existing consumers ignore the added optional field and the active flags are unchanged.

## NEW-BC-02 [Low] - Bloom calendar and nectar season disagree

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/catalog/data/apiary/apiary.json:14-15` (season 60-240); `src/farmbench/engine/bees.ts:998-1000` (nectar-flow gate), `:1187-1189` (gap factor), `:678-687` (calendar).
- **Why it matters:** the goldenrod window (flat 235-285, true 237-288) is active for ~45-50 days after the nectar season ends at day 240, so `apiaryBloomActive` reports bloom and the gap factor is 1 while `nectarFlow` is exactly zero (and winter feeding has begun). The observation advertises nectar that cannot be collected.
- **Improved fix:** validate that every bloom window lies inside the nectar season at catalog load (or clip), or apply the wildflower gap from the intersection of calendar bloom and nectar season so both authorities agree.
- **Positive regression:** on day 260 the observation does not claim an active nectar bloom while flow is zero.
- **Negative regression:** days 60-240 behaviour (windows, gap factor, flow) is unchanged.
