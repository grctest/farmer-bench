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
