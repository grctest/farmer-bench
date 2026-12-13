# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt
  (including `lat.md/flowers.md`), `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- The prompt's section-4 prose claiming no flower crop id/tool/unit/cooler/
  channel is contradicted by current source and by the prompt's own
  post-remediation notes; it is treated as **historical** and not repeated as
  an absence finding.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made.

## What was checked

- `FLOWER_CROP_IDS`/`isFlowerCropId`, `FLOWER_SALE_UNIT`, stems/bunch, net
  weight, `TRANSPLANT_CROPS`, `createFlowerCuttingState`,
  `flowerHarvestReady`, `flowerCutWindowAllows`, `applyFlowerHarvestCompletion`,
  `postFlowerCutLabour`, `flowerCoolingGate`, `flowerCoolerCapacityGate`,
  `holdFlowers`, `POSTHARVEST_LINES`/`processHarvestLot`/
  `advancePostharvestNight`/`POSTHARVEST_GRADED_SHELF_LIFE_DAYS`,
  `gradedLotSaleGate`, `directCapacityRemaining`, `directSalePriceCents`,
  `markets.json` florist rows, `buyerStandingKey`, `flowerEnterpriseBudget`,
  `flowerEnterpriseObservation`, `floweringHeatGroup`,
  `FLOWERING_HEAT_RULES`.
- Every caller of the flower grading line check and of `postFlowerCutLabour`.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
