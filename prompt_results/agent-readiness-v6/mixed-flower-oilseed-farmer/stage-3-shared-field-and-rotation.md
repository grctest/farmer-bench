# Stage 3 — Shared field and rotation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Both blocks write the shared field history; tight sunflower sequences are visible before planting.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| crop plan / history write | `engine/crop-plan.ts#recordCropPlan`, `engine/field-history.ts#withFieldHistory` | source-verified | supported |
| rotation acceptance / recency | `field-history.ts#rotationAcceptance`, `yearsSinceHistoryCrop`, `rotationDiversityIndex` | source-verified | supported |
| invariant | `invariants-extra.ts#assertHistoryAndGradedLots` | source-verified | supported |
| flower bloom heat calibration | no flower key (oilseed has one) | source-verified | **AUD-02 (open)** |

**Trace:** `record_crop_plan` → history append → rotation acceptance on later planting → observation of recency. Both enterprises write to the same field record without double-applying a penalty. Flower heat stress on the shared field is only generically weighted (AUD-02).

**Verdict: supported, with AUD-02 carried.** Economics not verifiable from source.
