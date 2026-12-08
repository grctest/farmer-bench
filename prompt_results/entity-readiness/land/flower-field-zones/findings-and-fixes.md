# Findings and fixes

No Critical finding was established from source. One High, one Medium, two Low.

Enhancement pass: F-01 to F-04 re-verified and confirmed; F-01's fix improved
(year alone is not a unique key); NEW-01 added (repeat-cut zone series is
cut-bounded, not season-bounded). See the summary at the end.

## F-01 (High) — Zone flower lot id omits the year → cross-season inventory id collision

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:1131` (`lotId = L-${fieldId}-${zoneId}-${cropId}-cut${cutNumber}`), consumed at `src/farmbench/engine/crop-zone-commit.ts:536-556`, enforced by `src/farmbench/engine/state/invariants.ts:1270-1273`.
- **Why it matters:** `cutNumber` resets each year (`flowerCutCycleForYear`), so cut 1 of year N+1 reproduces year N's cut-1 id. If the earlier lot is still held, `assertUnique(inventory ids, 'inventory lot')` throws during the tick (harness fault); otherwise two distinct lots share an id, breaking traceability of zone/cut/grade. This is exactly the "unique lot id per zone per cut" constraint.
- **Exact fix:** include the year (and day) in the id:
  `const lotId = \`L-${input.fieldId}-${input.zoneId}-${input.yearIndex}-${stand.cropId}${cutNumber === undefined ? '' : \`-cut${cutNumber}\`}\`;`
- **Positive regression:** two cuts in the same zone in consecutive years produce two distinct inventory ids and both pass `assertUnique`.
- **Negative regression:** a replayed cut (same zone/crop/year/cut) either reuses/updates the same lot or is rejected by `assertFlowerCutRolloverReplay`, never mints a second lot.
- Re-verified: `crop-zones.ts:1131` (source-verified); `cutNumber` is
  `flowerCycle.cutsThisYear + 1` (`crop-zones.ts:1046-1047`) and the cycle is
  year-normalized (`phenology.ts:314`), so the year collision is real;
  `invariants.ts:1270-1273` is the uniqueness check.
- Improved fix: the proposed id adds the year but the snippet keeps
  `-cut${cutNumber}`; `cutNumber` restarts at 1 whenever a zone is replanted
  (new `flowerCutting` at `crop-zones.ts:511-519`), so a same-year replant can
  still collide. Use the harvest day as well, or better a persisted per-zone lot
  sequence: `L-${fieldId}-${zoneId}-${yearIndex}-${day}-${cropId}-cut${cutNumber}`.
  Regression to add: replant the same flower crop on the same zone in one year;
  the second planting's cut 1 gets a fresh id.

## F-02 (Medium) — Zone GDD tables omit the flower crops

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:136-152` `ZONE_GDD_TARGETS`, `:155-171` `ZONE_GDD_BASE_C`, fallback at `:504-505`.
- **Why it matters:** a caller that omits `gddTarget`/`baseTempC` for a flower crop silently gets 1200 GDD / 10 °C. The live commit passes catalog values when present (`crop-zone-commit.ts:370-377`), but the silent fallback can mask a missing catalog value and produce a wrong bloom timing. (This is the residual of the prompt's "F-11 flower zones fall back to generic GDD".)
- **Exact fix:** add `cut_flowers`/`sunflower_flowers` entries sourced from their catalog `gdd` blocks, or throw when `ZONE_GDD_TARGETS[cropId]` is undefined for a crop in `FLOWER_CROP_IDS`.
- **Positive regression:** planting a flower zone with no explicit `gddTarget` uses the catalog flower GDD, not 1200.
- **Negative regression:** a non-flower crop keeps its existing table value; no legacy hash changes.
- Re-verified: `crop-zones.ts:136-152,155-171` contain no `cut_flowers` or
  `sunflower_flowers` rows (`sunflower` is a different crop id), and the
  fallback is still `crop-zones.ts:504-505` (source-verified).

## F-03 (Low) — No cross-zone cut-parity guard

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:1165-1210` (only the targeted zone's `cutsThisYear` advances).
- **Why it matters:** the prompt's defining constraint (1) describes a four-cut parity rule across zones. Current code advances each zone independently; there is no guard that all zones stay in step or an explicit documented skip. This may be intentional independence, but it is undocumented.
- **Exact fix:** either document per-zone independence in `lat.md/land-water.md`, or enforce parity in `harvestZone` by rejecting a cut when another zone is a full cut behind.
- **Positive regression:** all zones cut to 4 in lockstep remain at the same counter.
- **Negative regression:** a zone that fails (frost) does not block a healthy zone from cutting (documented skip).
- Re-verified: `crop-zones.ts:1165-1204` still advances only the targeted zone
  (source-verified); no cross-zone parity guard exists.

## F-04 (Low) — Stand `yieldUnit` defaults to `'bu'`

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:544` `yieldUnit: input.yieldUnit ?? 'bu'`.
- **Why it matters:** the harvest lot uses `FLOWER_SALE_UNIT` for flowers, so the lot is safe, but a flower stand created without an explicit unit carries `'bu'`, which downstream nutrient/settlement helpers may read.
- **Exact fix:** default to the flower sale unit when `isFlowerCropId(input.cropId)`:
  `yieldUnit: input.yieldUnit ?? (isFlowerCropId(input.cropId) ? FLOWER_SALE_UNIT : 'bu')`.
- **Positive regression:** a flower zone planted without `yieldUnit` carries the bunch unit.
- **Negative regression:** a corn zone still carries `'bu'`.
- Re-verified: `crop-zones.ts:544` still defaults to `'bu'`; the live flower
  commit passes the catalog unit (`crop-zone-commit.ts:370-377`), so this is a
  defensive gap only (source-verified).

## NEW-01 (Medium) — Repeat-cut zone series is cut-bounded, not season-bounded

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:1168-1173` (`appendZoneHistory`
  on every cut) -> `crop-zones.ts:1219-1236` (`.slice(-4)`) ->
  `src/farmbench/engine/field-history.ts:593-628` `withFieldZoneHistories`
  (dedupes `(cropId, yearIndex)` keeping the *first* occurrence).
- **Why it matters:** a repeat-cut flower zone writes one row per cut with the
  same `(cropId, yearIndex)`. Four cuts fill all four slots, so a single flower
  season evicts every prior season from `zone.priorCropHistory`; the mirror then
  collapses the four rows to one and *replaces* `field.zoneHistories[zoneId]`
  with that single row, dropping the older seasons from the field store too. The
  documented purpose of `hasHistoryRecordForCropYear`
  (`field-history.ts:37-53`: "repeat-cut crops append one record per cut, so
  rotation must not count each cut as a season", "shared by field and zone-series
  guards") is not applied on this path. Net effect: rotation memory for
  repeat-cut zones is silently reset each season, and the mirrored yield is the
  first cut's, not the season total (the whole-field path instead updates the
  row to the latest yield, `crop-completion-harvest.ts:150-170`).
- **Exact fix:** in `harvestZone`, write zone history through a once-per-crop-year
  guard (skip when `hasHistoryRecordForCropYear(zone.priorCropHistory, cropId,
  yearIndex)`, or update the existing row's yield instead of appending); in
  `withFieldZoneHistories`, keep the *latest* duplicate rather than the first.
- **Positive regression:** four cuts of one flower season leave exactly one
  history row per crop-year and the three prior seasons still present.
- **Negative regression:** two distinct crops harvested in the same zone in
  different years are both retained and the mirror does not drop either.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F-01 | Confirmed (source-verified, `crop-zones.ts:1131`); fix improved |
| F-02 | Confirmed (source-verified, `crop-zones.ts:136-152,155-171,504-505`) |
| F-03 | Confirmed (source-verified, `crop-zones.ts:1165-1204`) |
| F-04 | Confirmed (source-verified, `crop-zones.ts:544`) |
| NEW-01 | New (Medium, source-verified) |

Counts: confirmed 4, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 1.
