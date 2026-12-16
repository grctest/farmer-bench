# Findings and fixes - The root-cellar manager (ROOT-STORAGE-n / ROOT-STORE-n)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| RC-CALLER-CLIMATE | High | Historical, not re-verified | Caller-reported cellar temperature and humidity drive decay |
| RC-CURE-TIMERS | Medium | Historical, not re-verified | Cure timers are lot-day arithmetic rather than a climate-driven process |
| RC-FAILED-SPOILAGE | Medium | Historical, not re-verified | Failed-structure spoilage skips root stores |

## RC-CALLER-CLIMATE - Caller-reported cellar temperature and humidity drive decay

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** The cure/hold decay path reads temperature and humidity supplied by the caller rather than persisted cellar state, so the agent can declare an ideal cellar without paying for ventilation or energy.

**Evidence.** Prompt note records RC-05 as High; decay is `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`. Not re-probed.

**Fix.** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`

**Regression scenarios.**

- Positive: Decay uses the persisted cellar setpoints and a warm, dry cellar measurably loses more cwt than a cool humid one.
- Negative: A caller-supplied temperature must not change the loss of a lot already in store.

## RC-CURE-TIMERS - Cure timers are lot-day arithmetic rather than a climate-driven process

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The 10-14 day cure and 7-14 day hold are counted in lot-days instead of being accumulated from actual temperature/humidity exposure, so an interrupted cure still completes on schedule.

**Evidence.** Prompt note records RC-03; the store path is `src/farmbench/tools/registry/storage.ts#storageToolEntries`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/storage.ts#storageToolEntries`

**Regression scenarios.**

- Positive: A cure interrupted by a cold spell takes longer and a completed cure inside the band finishes on the published schedule.
- Negative: A normal cure's total days stay in the published band.

## RC-FAILED-SPOILAGE - Failed-structure spoilage skips root stores

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** `failedStorageSpoilageFactor` is applied to grain lots but not to root lots, so a failed cellar keeps storing at healthy decay rates.

**Evidence.** Prompt note records RC-04; the factor is `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`. Not re-probed.

**Fix.** `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`

**Regression scenarios.**

- Positive: A failed cellar spoils roots faster with a specific alert, and a repaired one returns to the normal rate.
- Negative: A healthy cellar's root loss is unchanged by the fix.

Back to the [pack index](README.md).
