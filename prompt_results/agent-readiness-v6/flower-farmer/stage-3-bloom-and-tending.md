# Stage 3 — Bloom and tending — cut-flower farmer (v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Effect | Evidence |
|---|---|---|---|---|
| Exposed | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` | field-work/scheduler/greenhouse registries | label/REI and weather windows | source-verified |
| Effective | `stageForGdd`, `FLOWERING_GDD_FRACTION`, `dailyQualityProduct` | `engine/phenology.ts` | flowering stage + stress into quality | source-verified |
| Effective | flower water sensitivity | `engine/yield.ts:208-209,267-273` | flowering-stage water peak cuts bunch yield | source-verified |
| Gap | `floweringHeatGroup`, `FLOWERING_HEAT_RULES` | `engine/crop-zones.ts:1343-1377` branches corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain, returns `undefined` for flower ids; `timing-curves.ts` has no flower key | AUD-02 | source-verified |

## Trace

Tending routes through live label/REI and field-weather gates; `stageForGdd` drives the stand to `flowering` and `dailyQualityProduct` folds stress into quality, while `yield.ts` applies flower-specific flowering water sensitivity to bunch yield. The dedicated flowering-heat gate is dead for flowers: `floweringHeatGroup` (`crop-zones.ts:1343-1377`) returns `undefined` for both flower ids, so hot bloom lowers grade/price only through generic sensitivity weights, not the calibrated flowering-heat rule (AUD-02, Medium).

Finding link: [AUD-02](../findings-and-fixes.md#aud-02--medium--flowering-heat-rule-has-no-flower-branch).

## Renewal (current source)

Renewed 2026-11-30: AUD-02 open — `floweringHeatGroup` has no flower branch. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
