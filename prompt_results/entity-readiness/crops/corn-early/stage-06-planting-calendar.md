# Stage 6 - Planting calendar

## Verdict

**Partially functional.** The Apr 10-May 25 window, Apr 15-May 5 optimum, 10 C soil gate, calibrated early-hybrid slope and the day-155 final-planting void are all live. One Low finding: the day-155 deadline is carried by a provisional **RMA** profile even though the hybrid is described as non-RMA (CE-03). The prompt's CE-02 (inherited full-season slopes) is not reproduced in current source.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Window | Catalog Apr 10-May 25, optimum Apr 15-May 5 | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified |
| Slope | Own `PLANTING_SLOPES.corn_early`: optimalDay 115, early 0.004, late 0.012, 10 C | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | source-verified |
| Calibrated window | Own `CALIBRATED_PLANTING_WINDOWS.corn_early`: optimal 105-125, late tiers 0.5%/day from 126, 1.5%/day from 141 | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | source-verified |
| Not inherited | `calibratedPlantingCropForCrop('corn_early')` returns `corn_early`, and the slope record is separate from corn's | `timing-curves.ts#calibratedPlantingCropForCrop` | source-verified (prompt CE-02 not reproduced) |
| Soil temp | 10 C gate blocks planting | `src/farmbench/engine/crop-zones.ts#calibratedPlantingSoilTempGate` | source-verified |
| Final planting | `FINAL_PLANTING_DAYS.corn_early = 155` from the RMA spread; after it `finalPlantingCoverage` returns `void_uninsured` and `FINAL_PLANTING_VOID_FACTOR` 0.7 applies | `timing-curves.ts#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `src/farmbench/engine/crop-completion.ts` | source-verified |
| **Non-RMA contradiction** | The day-155 deadline, APH 187.2 (195 x 0.96), premiums and 0.55 prevented-planting factor come from `RMA_CROP_PROFILES.corn_early`, a provisional alias profile, while the hybrid is described as non-RMA. | `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` | source-verified (CE-03) |
| Early/late consequences | Cold soil and crusting early; later planting loses GDD and voids coverage late | `plantingDateYieldFactor`, `finalPlantingCoverage`, `replantTriggered` | source-verified |
| Replant | Recommendation and economics are persisted; replanting goes through the normal planting order | `src/farmbench/engine/crop-zones.ts` (`replantRecommended`) | source-verified |

## Trace

The hybrid is priced on its own earlier window: the calibrated optimum is Jan days 105-125 (Apr 15-May 5), and late planting is steeper (1.2-1.5%/day) than corn's early slope. The remaining question is the insurance identity: the source treats `corn_early` as an RMA crop with a provisional profile while the brief calls it non-RMA. Either way the void factor is live, so a post-May-31 planting is priced, not silently covered.

## Findings

- **CE-03 (Low)** - RMA profile contradicts the non-RMA claim (see findings).
