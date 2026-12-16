# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified.
- Nightly shrink/spoilage writers clamp: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` caps cumulative loss at 0.95 and drops zero-quantity lots (committed-artifact, `lat.md/crops.md`); `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` clamps 0..100; `src/farmbench/engine/forage.ts` storage loss bands are per month by storage class (`lat.md/crops.md`); `src/farmbench/engine/postharvest.ts#pruneProcessedDays` caps the processed-mass map.
- Wet clock: `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` accrues hours; `src/farmbench/engine/drying.ts#clearWetClockIfDry` clears only at or below the catalog safe moisture, and only for grain/oilseed profiles with a published limit.
- Cold chain: `src/farmbench/engine/dairy-operations.ts#nextTankTempC` passive heat leak; `#TANK_TEMP_SAFE_MAX_C` 4 C and `#TANK_TEMP_FULL_DUMP_C` 9 C.
- No instant arbitrary reset: drying restarts the aging clock because moisture actually fell (`#dryGrainLot`), and heat damage stays stamped.
