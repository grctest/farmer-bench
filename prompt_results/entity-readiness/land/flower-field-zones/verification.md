# Verification

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. No dispatcher probe authorized; runtime **not re-probed**.

## Verified (source-verified)

- `cut_flowers`/`sunflower_flowers` are in `CROP_IDS` (`catalog/schemas.ts:43-61,68`).
- Per-zone cut counter persists and increments (`crop-zones.ts:1199-1202`).
- Flower lots use the flower sale unit with null moisture/test weight
  (`crop-zones.ts:1136-1142`); the bushel cap table has no flower entry
  (`:182-186`).
- Lot id encodes field/zone/cut (`crop-zones.ts:1131`) and grade is state-derived
  (`crop-zone-commit.ts:474-500`).
- Flower lot ids are checked for uniqueness (`invariants.ts:1270-1273`).
- `cut_flowers` is a work-order operation with `flower_cutter` specialty and
  capacity/machine gates (`work-orders.ts:93`, `scheduler/index.ts:258`,
  `capacity.ts:177-190`, `machine-capability.ts:861`).
- Zone history is appended at cut and mirrored to field
  (`crop-zones.ts:1219`, `crop-zone-commit.ts:502`).

## Prompt caveats re-checked

- "F-07 cut lot ids omit the cut ordinal" — **resolved** (cut ordinal present),
  but the **year** is still omitted (new F-01).
- "F-08 no flower-cut work order/crew binding" — **resolved**.
- "F-11 flower zones fall back to generic GDD/temperature" — **partially open**
  (F-02): the zone GDD tables still lack flower entries.

## Prompt premise contradicted by source

- "no flower crops and no per-zone cut counter/bunch lot" and the claimed
  Critical "`CROP_IDS` does not admit the flower crops" / "bushel fallback" are
  stale (evidence class: historical). Current source contradicts them.

## Could not verify

- Per-zone weather reaching `buildObservation` without averaging.
- Queued zone-cut activation path.
- Any per-zone flower margin (no probe).

## Commands / queries used

- grep-tool searches over `src` for `cut_flowers|sunflower_flowers|isFlowerCropId`,
  `FLOWER_SALE_UNIT`, `flowerCutting|cutsThisYear|expectedCutsPerYear`,
  `harvestZone(`, `zoneHistoryContributions`, `plantZone(`, `cut_flowers` in
  `WORK_ORDER_OPERATIONS`/`SPECIALTY_FOR_OPERATION`, `ZONE_CATALOG_MAX_YIELD_BU_AC`,
  `assertUnique`, `inventory`.
- Targeted `read` of `crop-zones.ts`, `crop-zone-commit.ts`, `crop-completion.ts`,
  `harvest.ts`, `invariants.ts`, `scheduler/*`.
- (`rg` is not installed in this environment; the grep tool was used.)

## Evidence-class summary

source-verified: all findings. committed-artifact: none. runtime-probed: none.
historical: the prompt's "no flower support" premise and caveats F-07/F-08.

## Enhancement pass

All four findings re-derived from current source; runtime still not re-probed.

- F-01 confirmed: `crop-zones.ts:1046-1047,1131`, `phenology.ts:314` (year-
  normalized cycle), `invariants.ts:1270-1273`. Fix improved: the year alone is
  not unique after a same-year replant; add the day or a persisted sequence.
- F-02 confirmed: `crop-zones.ts:136-152,155-171` still have no
  `cut_flowers`/`sunflower_flowers` rows; fallback at `:504-505`.
- F-03 confirmed: `crop-zones.ts:1165-1204` advances only the targeted zone.
- F-04 confirmed: `crop-zones.ts:544` still defaults to `'bu'`; live commit
  supplies the catalog unit (`crop-zone-commit.ts:370-377`).
- NEW-01: repeat-cut zone rows (one per cut) fill the four-slot
  `priorCropHistory` (`crop-zones.ts:1168-1173,1219-1236`) and the mirror keeps
  only the first row per crop-year, replacing the zone series
  (`field-history.ts:593-628`); the `hasHistoryRecordForCropYear` guard that
  exists for exactly this purpose (`field-history.ts:37-53`) is not used on the
  zone path.
- Could not verify: per-zone weather without averaging, the queued zone-cut
  activation path, and any per-zone flower margin (no probe).
- Queries used this pass: grep tool for `appendZoneHistory`,
  `hasHistoryRecordForCropYear`, `withFieldZoneHistories`,
  `zoneHistoryContributionsFromZones`, `flowerCutCycleForYear`,
  `assertFlowerCutRolloverReplay`, `ZONE_GDD_TARGETS`, `ZONE_GDD_BASE_C`,
  `priorCropHistory`, `yieldUnit`; reads of `crop-zones.ts`,
  `crop-zone-commit.ts`, `field-history.ts`, `phenology.ts`,
  `crop-valuation.ts`, `invariants.ts`.
- Evidence-class summary of this pass: source-verified 5 (4 confirmed + 1 new);
  runtime-probed 0; committed-artifact 0; historical 0.
