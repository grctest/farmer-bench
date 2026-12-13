# Stage 9 - Crops, livestock and storage interaction

Verdict: **Fully functional** (source-verified).

## Claim under test

The dryer's output is the lot's final moisture and grade. Dried moisture is persisted from `estimateDrying`; `advanceStoredCropQuality`/`grainGradeAfterStorageDays` govern the stored grade; `mycotoxinRiskIndex` >= 50 pushes a badly handled lot toward sample grade even after drying. Drying conserves dry matter apart from stated shrink, heat damage persists onto the lot and sale price, and the same bushels cannot be both fed and sold as graded grain.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Persisted moisture | `dryGrainLot` writes `moisturePct: target`, updates `storageQuality.moisturePct`, clears the wet clock when dry, resets the storage-loss share and the aeration target (`drying.ts` 787-860) | source-verified |
| Stored grade | `advanceStoredCropQuality` (`crop-quality.ts` 1218+) at Night; `grainGradeAfterStorageDays` 2786+ | source-verified |
| Mycotoxin | `mycotoxinRiskIndex` (`drying.ts` 1331+) with `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50; `effectiveGradeForLot` forces sample at every grain outlet | source-verified |
| Dry-matter conservation | `estimateDrying` shrink `output = qty*(100-m)/(100-target)`; `dryGrainLot` prices the resulting quantity | source-verified |
| Heat damage persists | Heat share + `heat_damaged` grade stamped on the lot; `dryingHeatDamageApplies` prevents compounding but a wetter re-dry can re-stamp; the dock is already in the unit price | source-verified |
| No duplicate feed/sale | One inventory lot; feed consumption removes quantity; sale removes/decrements it | source-verified |

## Notes

- Re-drying an already dry lot is refused (`ALREADY_DRY`), so a dry lot cannot pay a second shrink.
- The storage-quality aging clock restarts on the drying day, so pre-dry elapsed days are not re-applied.
