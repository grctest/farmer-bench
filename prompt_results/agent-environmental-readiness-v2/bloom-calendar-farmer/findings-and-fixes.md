# Findings and fixes - bloom calendar (re-audit)

Re-audit against current `src/` after remediation. Evidence labels:
**source-verified** (read in current source), **committed-artifact** (git
history, committed JSON), **historical** (previous report only).
**runtime-probed: none** - no test, check chain or 365-day season was run in
this audit (operator compute limit); every claim below is static.

Ids: `R-*` are this re-audit's ids. Previous ids (`H1`, `M1`, `M2`, `L1`,
`L2`) are mapped in the status table.

## Previous findings - status against current code

| Prev | Status | Evidence |
|---|---|---|
| H1 flat-30-day/no-March-offset conversion | **Resolved** | `src/farmbench/engine/bees.ts#apiaryBloomActive` lines 674-684 now calls `calendarMonthDayToRunDay` -> `core/calendar.ts#runDayFromCalendarDate` (113-134, March-origin, real month lengths, no leap). `observe-views.ts` bloomCalendar projection (4448-4462) uses the same helper. The uncommitted remediation diff shows the old `(month - 1) * 30 + day` removed. Residual: no regression test (R-L7). |
| M1 mowing a blooming cash crop cannot stamp blackout | **Still present** | See R-M1. Only `forage.ts#beginForageCut` (535-546) and `manage_pasture cut` (`field-work.ts` 1663-1672) write `lastForageCutDay`; `terminate_crop` and `terminate_cover` do not. |
| M2 bloom calendar hard-coded, not catalog-backed | **Still present** | See R-M3. `APIARY_BLOOM_CALENDAR` remains a source constant (`calibrated-livestock.ts` 471-502); `ApiaryCatalogSchema` (563-605) and `apiary.json` carry no bloom rows. |
| L1 bloom linkage not shown per hive | **Partially resolved** | `manage_bees inspect` now returns `apiaryObservationProjection(entry, state)` per colony (`registry-livestock-bees.ts` 186-190). `get_apiary_quality` still has no linkage/nectar window: remainder is R-M2. |
| L2 blackout binary for 45 days | **Still present** | See R-L1. `bloomBonusForField` (912-923) returns one fixed floor for the whole window. |

Still checked and working: the 1.25 crop-bloom bonus reaches the daily
nectar path (`bees.ts` 1246-1304), `BLOOM_CROPS` are real catalog crops
(`apiary-quality.ts` 876-883), a forage/pasture cut really triggers the
45-day dearth, and harvest/grade/buyer/settlement are live tools.

## Open findings (severity-ranked)

### High

#### R-H1. The wildflower bloom calendar is penalty-only in the honey path; it never supplies nectar

- **Evidence (source-verified):** `src/farmbench/engine/bees.ts#createApiarySystem` lines 1246-1272:
  `let blooming = inNectarSeason;` and the only `apiaryBloomActive(day)` term is
  `WILDFLOWER_GAP_FACTOR` (0.55) inside `if (seam?.fieldId !== undefined)`.
  `src/farmbench/engine/apiary-quality.ts#forageIndex` line 484:
  `bloomFactor = blooming ? 1 : FORAGE_DEARTH_FLOOR`, so the calendar never
  enters the forage factor unless `blooming` is already true. `bees.ts#apiaryAlerts`
  line 844 warns "Outside calibrated bloom windows: expect limited nectar flow",
  but unlinked colonies are unaffected. `manage_bees forage`
  (`registry-livestock-bees-actions.ts` 1596-1599) advertises `bloom calendar`
  as a bloom basis, contradicting the tick. Calendar windows are days 46-229
  (Apr 15-Oct 15) with gaps May 21-31 (days 82-92) and Jul 16-Aug 24 (days
  138-176); the catalog nectar season is days 60-240 (`apiary.json` 14-15).
- **Impact:** an agent cannot convert wildflower windows into honey. Unlinked
  hives earn full flow for the whole catalog season, including ~40 midsummer
  days with no wildflower window, while field-linked hives are penalised when
  their crop is not blooming even if wildflowers are. The persona's core skill
  is not rewarded, and the alert/advisory text misstates the mechanics.
- **Exact fix:** in `createApiarySystem`, compute `const wildflowerActive =
  apiaryBloomActive(day);` before the colony map. Change to
  `let blooming = inNectarSeason || wildflowerActive;` and
  `let bloomMultiplier = wildflowerActive ? 1 : WILDFLOWER_GAP_FACTOR;`. In the
  seam branch only multiply the field term:
  `bloomMultiplier *= bonus.nectarMultiplier;` and
  `blooming = bonus.blooming || wildflowerActive;`. Add a unit test that a
  no-seam colony gets a lower honey increment on day 90 (gap) than day 46
  (dandelion window) with the same weather.

### Medium

#### R-M1. Mowing/terminating a blooming crop still cannot stamp the nectar blackout

- **Evidence (source-verified):** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  `terminate_crop` branch (1778-1789) clears `cropStand` with no cut stamp.
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  `terminate_cover` branch (1621-1639) returns cover termination / intercrop
  termination with no stamp. `FieldState.lastForageCutDay` is documented as
  "Last pasture/forage cut" (`state/field-state.ts` 133-135) and is written only
  by `forage.ts#beginForageCut` (535-546) and `manage_pasture cut`
  (`tools/registry/field-work.ts` 1663-1672). The same cover_mix stand stamps
  through `mow_forage` but not through `terminate_cover`.
- **Impact:** terminating a flowering crop (the actual "mow a bloom crop"
  route, since `terminate_cover` is gated to cover/failed stands) leaves the
  colonies on full bloom-adjacent rations; the mowing penalty exists only on
  forage/pasture paths.
- **Exact fix:** add a dedicated `lastBloomRemovalYearIndex`/`lastBloomRemovalDay`
  to `FieldState`, stamp it in the `terminate_crop` completion and in
  `applyFieldOperationCompletion` for `terminate_cover`/`mulch`/`roll` when the
  stand was `flowering` or `grain_fill`, and read it in `bloomBonusForField`,
  `fieldNectarWindow` and `apiaryObservationProjection`. Do not reuse
  `lastForageCutDay`: it also gates `createHarvestWorkOrder`
  (`registry-work-order-harvest.ts` 245), so reusing it would block legitimate
  same-year harvests.

#### R-M2. `get_apiary_quality` still omits the per-colony bloom link, nectar window and blackout

- **Evidence (source-verified):** `tools/registry/foundation.ts#apiaryQuality`
  (778-900) returns `inBloom: blooming` from the global wildflower calendar
  (line 870), a wildflower-based `forageIndex` (831-838), and no
  `nectarWindow`, `cutBlackoutUntilDay`, `bloomCalendar`, or seam field.
  `apiary-quality.ts#apiaryObservationProjection` (1198-1314) is called only by
  `manage_bees inspect` (`registry-livestock-bees.ts` 186-190).
  `lat.md/livestock.md` line 55 claims the projection "derives siting, forage,
  bloom, mite and winter-risk evidence for observation and `get_apiary_quality`";
  neither half is fully true.
- **Impact:** the stage-1 orientation tool cannot answer "is this hive in
  blackout / which field drives its bloom", and its `forageIndex` uses a
  different bloom input than the tick that produces honey.
- **Exact fix:** in `apiaryQuality`, merge
  `apiaryObservationProjection(entry, state)` into each row (at minimum
  `nectarWindow`, `linkedFieldId`, `bloomMultiplier`) and reconcile
  `lat.md/livestock.md` with whatever ships.

#### R-M3. Bloom calendar remains a source constant, not catalog-backed

- **Evidence (source-verified):** `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`
  (471-502); `catalog/schemas.ts#ApiaryCatalogSchema` (563-605) has no bloom
  rows; `catalog/data/apiary/apiary.json` has none; `catalog/apiary.ts#parseApiaryCatalog`
  is schema-only.
- **Impact:** an operator or agent cannot tune the windows, and the "calibrated"
  calendar is not part of the catalog authority or its provenance hash.
- **Exact fix:** add an optional `bloom_calendar` array (`forage`, month/day
  start/end) to the schema and `apiary.json`, load it through the apiary
  catalog, thread it into `apiaryBloomActive`/`createApiarySystem`, keep
  `APIARY_BLOOM_CALENDAR` as the validated default, and validate each row with
  `runDayFromCalendarDate` at load.

#### R-M4. Apiary observation attaches one field's nectar window to every colony

- **Evidence (source-verified):** `observe-views.ts#projectApiaryBlocks`
  4330-4345 selects `nectarField = cutFields[0] ?? state.fields[0]` and computes
  a single `nectarWindow`; line 4386 spreads that same object into every entry
  of `state.apiary.map`. `apiaryObservationProjection` (1216-1218) does resolve
  each colony's own seam field, but is not used here.
- **Impact:** the blackout/bloom readout can belong to an unrelated field: an
  agent may be told hives are in blackout when they are not, or miss a real
  blackout.
- **Exact fix:** inside the map call
  `apiaryObservationProjection(entry, state)` (already exported and
  seam-aware), or call `fieldNectarWindow` on the colony's seam field; delete
  the shared precomputed value.

#### R-M5. Bloom-derived floral purity is latched on the first settlement and never refreshed

- **Evidence (source-verified):** `bees-winter-storage.ts#settleApiaryWinterAndStorage`
  122-123 uses `entry.honeyFloralPurityPct ?? (blooming ? 92 : bloomActive ? 88 : 80)`;
  `bees.ts` writes the result back every tick (1545); harvest writes the same
  grade value back (`registry-apiary-harvest.ts` 328); no writer clears it
  (grep over `src/`). A colony established in winter gets 80 (grade B/C)
  permanently, and later bloom or blackout cannot change it.
- **Impact:** the bloom calendar reaches honey grade only on the colony's first
  tick; the "bloom-derived purity" linkage is effectively a one-shot snapshot.
- **Exact fix:** recompute purity on each Night settlement from the current
  bloom (or blend by honey added since the last settlement) and reset it after
  harvest so a new crop re-snapshots; add a test that a colony established in
  winter then blooming in spring upgrades from B to A.

#### R-M6. `near_bloom` placement factor is label-only

- **Evidence (source-verified):** `bees.ts#apiaryPlacementFactor` (179-187)
  returns the catalog factor whenever `site === 'near_bloom'`, with no field or
  anthesis input. `manageBeesPlace` (179-205) computes `bloomField` but uses it
  only for geography; `manageBeesReposition` (1270-1288) is the same. A split
  daughter inherits `placementFactor` without a seam (1165-1183).
- **Impact:** a free 1.15 nectar multiplier on a bare yard, and it is inherited
  by daughters. The placement is one-shot (`placementConfigured`, 107-113), so
  a mislabeled site is sticky.
- **Exact fix:** pass the resolved `bloomField` (crop in `BLOOM_CROPS` and
  stand at `flowering`/`grain_fill`) into `apiaryPlacementFactor` and return 1
  when it is false; apply in place, reposition and split.

#### R-M7. No tool can unlink a colony from a field seam

- **Evidence (source-verified):** `registry-apiary-upkeep.ts#upsertApiarySeam`
  (97-114) merges the patch over the prior seam; `manageBeesReposition`
  (1258-1263) builds `targetSeam` with `siteKind` but a `fieldId` only when a
  briefing/plan supplies one; `manageBeesPlace` refuses a second call (107-113).
  Repositioning without `fieldId` therefore keeps the old link.
- **Impact:** one bad link permanently exposes the hive to 0.3-0.7 nectar
  multipliers for the rest of the run; the agent cannot recover except by
  disposing the colony.
- **Exact fix:** accept `fieldId: null`/`detach: true` in reposition (remove
  `fieldId` from the seam) or add a `manage_bees unlink` action; test that the
  colony returns to the unlinked path.

### Low

#### R-L1. Blackout stays a flat 45-day binary dearth

- **Evidence (source-verified):** `apiary-quality.ts#bloomBonusForField`
  (912-923) returns `FORAGE_DEARTH_FLOOR` (0.3) for every day 0-45 after a cut,
  then the full bloom multiplier; `cutBlackoutUntilDay` is a hard edge
  (`observe-views.ts` 732-733, `apiary-quality.ts` 1264-1265).
- **Fix:** grade the floor by days since cut with regrowth recovery, e.g.
  `0.3 + 0.7 * min(1, daysSince / FORAGE_CUT_NECTAR_WINDOW_DAYS)`, publish the
  curve in `basis`, and keep the hard cap at the window end.

#### R-L2. `cutBlackoutUntilDay` can exceed 365 and mixes year/day

- **Evidence (source-verified):** `observe-views.ts#fieldNectarWindow` line 733
  and `apiary-quality.ts#apiaryObservationProjection` line 1265 compute
  `cutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS`. A cut on day 350 reports
  `cutBlackoutUntilDay: 395`, which is not a valid day.
- **Fix:** compute the absolute end ordinal
  (`yearIndex * 365 + day + 45`) and project `{yearIndex, day}` through
  `clockFromAbsoluteRunDay`/`calendarDateFromRunDay`, or clamp and label it.

#### R-L3. Nectar-season wrap-around is handled four different ways

- **Evidence (source-verified):** `bees.ts` 1056-1060 computes the wrapped
  length for a start>end season, but `inNectarSeason` (1079-1081) does not wrap;
  the feed action (`registry-livestock-bees-actions.ts` 388-399) wraps; the
  auction sale (`registry-livestock-sales.ts` 580-603) rejects start>end; the
  contract offers (`registry-apiary-contracts.ts` 242-252) reject it too.
- **Impact:** a catalog season like 200-100 is half-supported: colony feed and
  keep phases assume a 266-day season while flow, sales and offers assume none.
- **Fix:** one shared `inNectarSeason(day, start, end)` and `nectarSeasonDays`
  helper in `apiary-gates.ts`, used by every reader; add tests for a wrapped
  season.

#### R-L4. Catalog nectar season and calibrated bloom calendar disagree by ~2 weeks at each end

- **Evidence (source-verified):** `apiary.json` 14-15 sets days 60-240
  (Apr 29-Oct 26); `APIARY_BLOOM_CALENDAR` maps to days 46-229 (Apr 15-Oct 15)
  through `runDayFromCalendarDate`. Flow is zero before day 60
  (`bees.ts` 1079-1081), so the first 14 dandelion days earn nothing, and flow
  continues 11 days after the last goldenrod window.
- **Fix:** derive one from the other (catalog season from the bloom calendar,
  or the calendar from the season), document the single authority, and update
  `apiary.json`/`lat.md` accordingly.

#### R-L5. `bloomCalendar` observation rows lose the forage name

- **Evidence (source-verified):** `observe.ts` 1692-1696 types rows as
  `{startDay, endDay, active}`; `observe-views.ts` 4448-4462 maps them without
  `window.forage`. The agent sees four anonymous windows.
- **Fix:** add `forage` (and the month/day bounds) to the row type and
  projection.

#### R-L6. Blackout readout points at `harvest_field`, which cannot clear it

- **Evidence (source-verified):** `observe-views.ts` line 739 and
  `apiary-quality.ts` line 1270 set `enablingTool: 'harvest_field'` when in
  blackout. No writer clears `lastForageCutDay`; harvesting a forage field does
  not clear it, and re-cutting resets the 45 days.
- **Fix:** omit `enablingTool` for the blackout or point to a real regrowth
  action; put "clears N days after the cut" in `basis`.

#### R-L7. Bloom-calendar conversion fix has no regression test

- **Evidence (source-verified):** test search finds only
  `tests/unit/engine/calibrated-livestock.test.ts` (calendar length/match) and
  `tests/unit/observation-completeness-sales.test.ts` (boolean `active`); no
  test for `apiaryBloomActive` day mapping.
- **Fix:** add `apiaryBloomActive(runDayFromCalendarDate(4, 15)) === true`,
  day 45 false, day 229 true, day 230 false, and one gap day (90 false).

#### R-L8. Apiary bloom checks bypass `stageForStandGdd`

- **Evidence (source-verified):** `bees.ts` line 1103,
  `registry-livestock-bees-actions.ts` line 1591 and
  `registry-apiary-contracts.ts` line 112 recompute stages with plain
  `stageForGdd`. `phenology.ts#stageForStandGdd` (650-675) adds the flower-cut
  and vernalization overrides. A vernalization-gated winter-wheat stand can be
  counted as flowering while its persisted stage is vegetative.
- **Fix:** use `stageForStandGdd(stand, stand.gddAccrued, stand.gddTarget)` in
  those checks, or trust `stand.stage` when it is defined.

#### R-L9. Bloom/nectar constants are hard-coded with no calibration record

- **Evidence (source-verified):** `WILDFLOWER_GAP_FACTOR = 0.55`
  (`bees.ts` 83), `DROUGHT_DEARTH_SEVERITY = 0.6` (96),
  `FORAGE_DEARTH_FLOOR = 0.3` (`apiary-quality.ts` 40),
  `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (894), and the 1.25 bloom bonus (933) are
  literals. None appear in `ApiaryCatalogSchema` or `lat.md`.
- **Fix:** move them into the apiary catalog with provenance (or document the
  calibration basis in `lat.md`), and add provisional-register entries when
  they are estimates.

#### R-L10. `bloom-calendar-farmer` counterfactual prices corn yield, not honey

- **Evidence (source-verified):** `runner/lifecycle-drivers-environmental.ts`
  1121-1124 registers `cropLens('bloom-calendar-farmer', 'growing crops yield',
  165, 75, ...)`; `cropTransform` (313-322) patches a corn stand on the first
  field. No apiary/honey lens exists among the 120 lenses.
- **Impact:** the evidence named for this persona never exercises
  bloom -> honey, so an apiary regression would not be caught by the lens.
- **Fix:** add an apiary counterfactual (e.g. patch a colony's seam to a
  blooming field vs a mown field and price `honey lot value`), or rename this
  lens and document that the honey evidence is the `honey_grade` lens.
