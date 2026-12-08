# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 - Specialist calibration/parts-lead seams not verified in this audit (Low, scope note)

- Evidence class: **not re-probed** / **source-verified (catalog)**.
- Catalog ids exist (`potato_harvester_2row:864`, `beet_defoliator_lifter:891`, `flower_cutter:749`), and core quality/frost/flower helpers exist (`rootFrostExposureLossPct` `crop-quality.ts:471`, `flowerCutWindowAllows` `flower-contract.ts:113`), but the 35/42-day parts lead, digger/lifter depth calibration and fire/spill seams were not traced end-to-end.
- Why it matters: the prompt's N5 (break a specialist implement in its only window) and P3 (winterize) remain unconfirmed, not failed.
- Exact fix: extend the audit with `repairPartsDelayDays`/`customHireWindowAvailable`/`rollMachineFireIgnition` traces and a fixed-seed probe.
- Positive regression: break harvester → parts delay → custom hire preserves window.
- Negative regression: repair twice → second claim `REPAIR_ALREADY_PENDING`, no double charge.
- Re-verified: `equipment.json:749, 864, 891`; `crop-quality.ts:471`; `flower-contract.ts:113`; `flower-quality.ts:55` (source-verified). `rootFrostExposureLossPct` is live via `applyRootFrostExposure` (`agronomy.ts:2146`); the specialist fire/spill/parts-lead chains remain not re-probed.

## New findings (enhancement pass)

## NEW-01 - Flower harvest stamps cooler setpoints without reserving cooler capacity or linking the lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** flower harvest in `crop-completion.ts:1445` (`flowerCoolingGate` only), `:1479-1486` (`heldStorageQuality` copies `holdingTempC`/`holdingRhPct`), `:1537-1558` (lot minted through `harvestToInventory`); `harvest.ts:915-926` (no `storageStructureId` on the minted lot); `storage.ts:1325-1335` (`hold_flowers` is the only action that calls `flowerCoolerCapacityGate` and the only writer of the cooler id; `observe-alerts.ts:2305` only reads it).
- **Why it matters:** the harvest path checks only that a serviceable cooler exists, then stamps cooler temperature/RH on the lot. `advanceStoredCropQuality` treats a numeric `holdingTempC` as `holdingMode: 'cooler'` even when `storageStructureId` is absent (`crop-quality.ts:1253-1289`, `flower-quality.ts:160-176`), so an unlimited number of harvested lots get cooler-grade vase-life decay without consuming bunch capacity. Because the lot is not linked to the cooler, a later cooler failure is also invisible to it (`flowerLotHoldingFailed` returns false for unstamped lots, `infrastructure-assets.ts:532-539`), and the capacity gate in `hold_flowers` is the only real reservation.
- **Exact fix:** at harvest, either stamp `storageStructureId` to the cooler after `flowerCoolerCapacityGate` accepts the bunch quantity, or do not stamp cooler setpoints until `hold_flowers` reserves capacity; queue the order with `COOLER_FULL` when capacity is short.
- **Positive regression:** harvest into a cooler with fewer remaining bunches than the lot → order queues with `COOLER_FULL`, lot keeps ambient holding.
- **Negative regression:** `hold_flowers` once → capacity reserved once, lot stamped, and a failed cooler condition downgrades the lot's decay mode.

The original audit proved no functional defect; the enhancement pass adds NEW-01
from re-reading the flower harvest path.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F1 | Confirmed | Remains an explicit coverage limit; cited catalog ids and helpers still exist |
| NEW-01 | New | Harvest stamps cooler setpoints without capacity reservation or cooler link |
