# Stage 6 - Heat at flowering

Predicted and actual flowering through GDD/vernalization/photoperiod into stage-specific heat loss, grade and yield. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Stand creation | `createCropStand` records crop, planting day, target GDD and population | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified | Pass |
| GDD accrual | `gddForDay` uses daily temperature with the crop base; `solarGddModifier` adjusts for solar radiation | `phenology.ts#gddForDay`, `#solarGddModifier` (`:1095`) | source-verified | Pass |
| Stage | `stageForGdd` and `stageForStandGdd` map accumulated GDD to stage; an un-vernalized winter stand stays vegetative | `phenology.ts#stageForGdd`, `#stageForStandGdd` (`:680`) | source-verified | Pass |
| Vernalization | Chilling-hour requirement is enforced before reproductive stages | `phenology.ts#vernalizationProgress`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS` | source-verified | Pass |
| Photoperiod | Day length modulates development for sensitive crops | `phenology.ts#photoperiodFactor` | source-verified | Pass |
| Predicted flowering | Flowering date is projected from the stand's GDD target and current progress, and is observable | `phenology.ts` flowering projection; `observability.ts` field status |
| Heat loss | Stage-specific heat at flowering reduces yield through `floweringHeatYieldFactor`, consumed by the crop kill-gate path | `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`; `src/farmbench/engine/crop-kill-gates.ts:174` | source-verified | Pass |
| Quality | `dailyQualityProduct` compounds daily quality factors, so heat at flowering reaches the persisted quality/grade | `phenology.ts#dailyQualityProduct`; `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | source-verified | Pass |
| Sale parity | The persisted grade/quality is the same lot field used by every sale outlet | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | Pass |

## Notes

- Heat loss is in the settlement/gate path, not a display-only advisory (source-verified caller `crop-kill-gates.ts:174`).
- The same persisted quality reaches spot, elevator, direct and specialty outlets through the shared lot price reader (source-verified).
