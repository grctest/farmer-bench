# 02 — Stone scoring

Trace `stoneBruiseDockagePct`; is a stony field's dockage computed and stored on the lot?

**Verdict: PASS on the quantity dockage and the stored lot stamp; FAIL on the zoned price
factor (see stage 03).**

## Source trace

- `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` (line 324): `load * 0.04`,
  clamped 0..3 → 0 / 0.04 / 0.08 / 0.12.
- `stoneDockageSensitivityForCrop` (soil-grading.ts:312): root crops 1.5×, small grains 0.5×,
  pumpkin 0.6×, oilseeds 0.7×.
- `stoneQualityFactor` (soil-grading.ts:249-256): `max(0.7, 1 − dockage × sensitivity)`;
  folded into `soilGradingQualityFactor` (soil-grading.ts:523-548) together with soil class,
  compaction, rooting depth and lime.
- **Whole-field harvest path** (live, called via `applyCropWorkOrderCompletion` →
  `applyHarvestCompletion`):
  - `crop-completion-harvest.ts:994-999` computes `stoneLoad`/`stoneDockage` for stone-sensitive crops;
  - `crop-completion-harvest.ts:1001-1020` folds `soilGradingQualityFactor(... stoneLoad, cropId)`
    into `gradingFactor` → `settledValueFactor` → `valueCentsPerUnit`;
  - `crop-completion-harvest.ts:1512` multiplies `harvestedQuantity` by `(1 - stoneDockage)`;
  - the lot stores `harvestReport.stoneLoad` (crop-completion-harvest.ts:1568).
- **Zoned harvest path** (the seed-1 default — `F-001` opens with zones `Z-01`, `Z-02`):
  - `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` computes the same
    `stoneDockage` (crop-zone-commit.ts:450-457) and passes it to `buildZoneHarvestLot`
    (crop-zone-commit.ts:1497-1503 → `crop-zones.ts:1482`);
  - `buildZoneHarvestLot` applies `stoneDockageFactor` to **quantity only**
    (`crop-zones.ts:1482-1485`);
  - the zoned path **never calls `soilGradingQualityFactor` / `stoneQualityFactor`**, so the lot's
    `valueCentsPerUnit` carries no stone price drag; it also does not stamp `harvestReport.stoneLoad`
    on the zoned lot (crop-zone-commit.ts:1170-1250 region has no stoneLoad stamp; the probe's
    zoned `lots` show `stoneLoad` absent).
- Lot-level observation of the dockage: `observe-views.ts:1692-1706` derives
  `stoneDockageShare` / `stoneDockagePct` from `lot.harvestReport?.stoneLoad` — which is
  present on the whole-field lot but absent on the zoned lot.

## Runtime evidence (seed 1)

Zoned (default) potato field, harvest via `harvest_field`:

| Arm | Lot qty (cwt, per zone) | lot value/cwt | `harvestReport.stoneLoad` |
|---|---|---|---|
| STONY (load 2) | 4,609 | 917 | n/a (not stamped) |
| CLEAN (load 0) | 5,238 | 917 | n/a |
| PICKED (load 1 after pick) | 4,924 | 917 | n/a |

4,609 / 5,238 = 0.88 ⇒ the `(1 − 0.12)` quantity dock landed. But per-unit value is identical
for stony and clean zoned lots, proving the `stoneQualityFactor` price leg never touches the zoned
lot. The one-arm whole-field counterfactual (`STONY_WHOLEFIELD`) produced 9,504 cwt at **824 cwt**
and `harvestReport.stoneLoad: 2` vs clean 10,800 cwt at 936 cwt (824/936 = 0.88).

## What is broken or missing for an AI agent

1. On the seed-1 default (zoned) field, the stone load reduces **tonnage only**; the grade/price
   drag the docs describe (`soilGradingQualityFactor` folds `stoneQualityFactor`) never applies.
2. Zoned lots do not carry `harvestReport.stoneLoad`, so `get_spot_quote` / `get_observation`'s
   `stoneDockagePct` is null for them (observe-views.ts:1692-1706 early-returns null when
   `harvestStoneLoad === undefined`).
3. On the whole-field path both the quantity dock and the price factor apply to the same load
   (0.88 × 0.88 = 0.7746 for a load-2 potato, 22.6% total), i.e. the published 0.04/load dockage
   is applied twice. This is a calibration ambiguity in the whole-field path.

## Fixes

- `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` — compute
  `soilGradingQualityFactor({ ..., stoneLoad: stoneLoadForZone, cropId })` (same call as
  `crop-completion-harvest.ts:1001`) and multiply it into `valueFactor`, so zoned and whole-field
  settlements agree.
- Stamp `stoneLoad` on the zoned lot's `harvestReport` beside `stoneDockage`
  (crop-zone-commit.ts:1501) so `observe-views.ts:1692` can publish the dockage share.
- Decide the double-dock policy once: either drop the `(1 - stoneDockage)` quantity factor in
  `crop-completion-harvest.ts:1512` and keep `stoneQualityFactor`, or zero the stone term in the
  settlement `soilGradingQualityFactor` call (crop-completion-harvest.ts:1001) when quantity is
  already docked.
