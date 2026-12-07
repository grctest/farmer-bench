# Findings and fixes

No Critical finding was established from source. One High, one Medium, two Low.

## F-01 (High) — Zone flower lot id omits the year → cross-season inventory id collision

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:1131` (`lotId = L-${fieldId}-${zoneId}-${cropId}-cut${cutNumber}`), consumed at `src/farmbench/engine/crop-zone-commit.ts:536-556`, enforced by `src/farmbench/engine/state/invariants.ts:1270-1273`.
- **Why it matters:** `cutNumber` resets each year (`flowerCutCycleForYear`), so cut 1 of year N+1 reproduces year N's cut-1 id. If the earlier lot is still held, `assertUnique(inventory ids, 'inventory lot')` throws during the tick (harness fault); otherwise two distinct lots share an id, breaking traceability of zone/cut/grade. This is exactly the "unique lot id per zone per cut" constraint.
- **Exact fix:** include the year (and day) in the id:
  `const lotId = \`L-${input.fieldId}-${input.zoneId}-${input.yearIndex}-${stand.cropId}${cutNumber === undefined ? '' : \`-cut${cutNumber}\`}\`;`
- **Positive regression:** two cuts in the same zone in consecutive years produce two distinct inventory ids and both pass `assertUnique`.
- **Negative regression:** a replayed cut (same zone/crop/year/cut) either reuses/updates the same lot or is rejected by `assertFlowerCutRolloverReplay`, never mints a second lot.

## F-02 (Medium) — Zone GDD tables omit the flower crops

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:136-152` `ZONE_GDD_TARGETS`, `:155-171` `ZONE_GDD_BASE_C`, fallback at `:504-505`.
- **Why it matters:** a caller that omits `gddTarget`/`baseTempC` for a flower crop silently gets 1200 GDD / 10 °C. The live commit passes catalog values when present (`crop-zone-commit.ts:370-377`), but the silent fallback can mask a missing catalog value and produce a wrong bloom timing. (This is the residual of the prompt's "F-11 flower zones fall back to generic GDD".)
- **Exact fix:** add `cut_flowers`/`sunflower_flowers` entries sourced from their catalog `gdd` blocks, or throw when `ZONE_GDD_TARGETS[cropId]` is undefined for a crop in `FLOWER_CROP_IDS`.
- **Positive regression:** planting a flower zone with no explicit `gddTarget` uses the catalog flower GDD, not 1200.
- **Negative regression:** a non-flower crop keeps its existing table value; no legacy hash changes.

## F-03 (Low) — No cross-zone cut-parity guard

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:1165-1210` (only the targeted zone's `cutsThisYear` advances).
- **Why it matters:** the prompt's defining constraint (1) describes a four-cut parity rule across zones. Current code advances each zone independently; there is no guard that all zones stay in step or an explicit documented skip. This may be intentional independence, but it is undocumented.
- **Exact fix:** either document per-zone independence in `lat.md/land-water.md`, or enforce parity in `harvestZone` by rejecting a cut when another zone is a full cut behind.
- **Positive regression:** all zones cut to 4 in lockstep remain at the same counter.
- **Negative regression:** a zone that fails (frost) does not block a healthy zone from cutting (documented skip).

## F-04 (Low) — Stand `yieldUnit` defaults to `'bu'`

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/crop-zones.ts:544` `yieldUnit: input.yieldUnit ?? 'bu'`.
- **Why it matters:** the harvest lot uses `FLOWER_SALE_UNIT` for flowers, so the lot is safe, but a flower stand created without an explicit unit carries `'bu'`, which downstream nutrient/settlement helpers may read.
- **Exact fix:** default to the flower sale unit when `isFlowerCropId(input.cropId)`:
  `yieldUnit: input.yieldUnit ?? (isFlowerCropId(input.cropId) ? FLOWER_SALE_UNIT : 'bu')`.
- **Positive regression:** a flower zone planted without `yieldUnit` carries the bunch unit.
- **Negative regression:** a corn zone still carries `'bu'`.
